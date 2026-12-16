import type { AppData, ClozeCard, Flashcard, Result } from '../types';
import { removeCards } from './appData';
import { initialLeitnerState } from './leitner';
import { messages } from './messages';
import { err, ok } from './result';

// ---------- text ----------

type Token = { kind: 'text'; text: string } | { kind: 'blank'; answer: string };

/**
 * Splits cloze text into plain text and blanks in one pass. Single "[" or "]" are plain text.
 * Errors: stray "]]", unclosed "[[", "[[" nested inside a blank, empty blank.
 */
function tokenizeCloze(text: string): Result<Token[]> {
  const tokens: Token[] = [];
  let pos = 0;
  while (pos < text.length) {
    const open = text.indexOf('[[', pos);
    const close = text.indexOf(']]', pos);
    if (close !== -1 && (open === -1 || close < open)) return err(messages.clozeStrayClose);
    if (open === -1) {
      tokens.push({ kind: 'text', text: text.slice(pos) });
      break;
    }
    if (open > pos) tokens.push({ kind: 'text', text: text.slice(pos, open) });

    const end = text.indexOf(']]', open + 2);
    if (end === -1) return err(messages.clozeUnclosed);
    const nested = text.indexOf('[[', open + 2);
    if (nested !== -1 && nested < end) return err(messages.clozeNested);
    const answer = text.slice(open + 2, end).trim();
    if (answer === '') return err(messages.clozeEmptyBlank);

    tokens.push({ kind: 'blank', answer });
    pos = end + 2;
  }
  return ok(tokens);
}

/**
 * The blanks of a cloze text, trimmed, in order. A blank's text is its identity
 * (case-sensitive), so two blanks with the same text are an error.
 */
export function parseCloze(text: string): Result<string[]> {
  const tokens = tokenizeCloze(text);
  if (!tokens.ok) return tokens;
  const blanks: string[] = [];
  for (const token of tokens.value) {
    if (token.kind !== 'blank') continue;
    if (blanks.includes(token.answer)) return err(messages.clozeDuplicate(token.answer));
    blanks.push(token.answer);
  }
  if (blanks.length === 0) return err(messages.clozeNoBlank);
  return ok(blanks);
}

export interface ClozeSegment {
  /** 'target' is the blank this card asks for; other blanks are revealed as plain text. */
  kind: 'text' | 'target';
  text: string;
}

/** The text with brackets removed, split so the target blank can be hidden or highlighted. */
export function getClozeSegments(text: string, target: string): ClozeSegment[] {
  const tokens = tokenizeCloze(text);
  if (!tokens.ok) return [{ kind: 'text', text }];
  return tokens.value.map((token): ClozeSegment =>
    token.kind === 'text'
      ? { kind: 'text', text: token.text }
      : { kind: token.answer === target ? 'target' : 'text', text: token.answer },
  );
}

/** Question of a cloze card: its blank shown as «[...]», the other blanks revealed. */
export function renderClozeQuestion(text: string, hiddenAnswer: string): string {
  return getClozeSegments(text, hiddenAnswer)
    .map((segment) => (segment.kind === 'target' ? '[...]' : segment.text))
    .join('');
}

/** True if the text is valid cloze text and contains this blank. */
export function isValidClozeCard(text: string, clozeAnswer: string): boolean {
  const blanks = parseCloze(text);
  return blanks.ok && blanks.value.includes(clozeAnswer);
}

/**
 * Returns a check that accepts cloze cards one by one only if they agree with the first card
 * seen for the same note: same text, same deck, a different blank. Basic cards always pass.
 */
export function createClozeSiblingCheck(): (card: Flashcard) => boolean {
  const notes = new Map<string, { text: string; deckId: string; answers: Set<string> }>();
  return (card) => {
    if (card.kind !== 'cloze') return true;
    const note = notes.get(card.noteId);
    if (note === undefined) {
      notes.set(card.noteId, { text: card.text, deckId: card.deckId, answers: new Set([card.clozeAnswer]) });
      return true;
    }
    if (note.text !== card.text || note.deckId !== card.deckId || note.answers.has(card.clozeAnswer)) {
      return false;
    }
    note.answers.add(card.clozeAnswer);
    return true;
  };
}

// ---------- notes ----------

function isNoteCard(card: Flashcard, noteId: string): card is ClozeCard {
  return card.kind === 'cloze' && card.noteId === noteId;
}

function newClozeCard(
  id: string,
  deckId: string,
  noteId: string,
  text: string,
  clozeAnswer: string,
  now: number,
): ClozeCard {
  return { id, deckId, kind: 'cloze', noteId, text, clozeAnswer, createdAt: now, ...initialLeitnerState(now) };
}

/** One new card per blank, all sharing a new noteId and the text; box 1, due now. */
export function addClozeNote(
  data: AppData,
  deckId: string,
  text: string,
  newId: () => string,
  now: number,
): Result<AppData> {
  if (!data.decks.some((d) => d.id === deckId)) return err(messages.deckNotFound);
  const blanks = parseCloze(text);
  if (!blanks.ok) return blanks;

  const noteId = newId();
  const trimmed = text.trim();
  const cards = blanks.value.map((answer) => newClozeCard(newId(), deckId, noteId, trimmed, answer, now));
  return ok({ ...data, cards: [...data.cards, ...cards] });
}

/**
 * Changes the note's text. Blanks that are still there keep their card (id, box, nextReviewAt);
 * new blanks get new cards; cards of removed blanks are deleted (and leave the session queue).
 * Invalid text changes nothing.
 */
export function editClozeNote(
  data: AppData,
  noteId: string,
  newText: string,
  newId: () => string,
  now: number,
): Result<AppData> {
  const noteCards = data.cards.filter((c) => isNoteCard(c, noteId));
  const first = noteCards.at(0);
  if (first === undefined) return err(messages.noteNotFound);
  const blanks = parseCloze(newText);
  if (!blanks.ok) return blanks;

  const text = newText.trim();
  const kept = new Set(blanks.value);
  const existing = new Set(noteCards.map((c) => c.clozeAnswer));
  const removed = new Set(noteCards.filter((c) => !kept.has(c.clozeAnswer)).map((c) => c.id));

  const updated = data.cards.map((c) => (isNoteCard(c, noteId) && kept.has(c.clozeAnswer) ? { ...c, text } : c));
  const added = blanks.value
    .filter((answer) => !existing.has(answer))
    .map((answer) => newClozeCard(newId(), first.deckId, noteId, text, answer, now));

  return ok(removeCards({ ...data, cards: [...updated, ...added] }, removed));
}
