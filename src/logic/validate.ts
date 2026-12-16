import { SCHEMA_VERSION } from '../types';
import type {
  AnswerOutcome,
  Box,
  Deck,
  ExportData,
  Flashcard,
  LoadResult,
  Result,
  SessionAnswer,
  Settings,
  StudySession,
} from '../types';
import { DEFAULT_SETTINGS, emptyAppData } from './appData';
import { createClozeSiblingCheck, isValidClozeCard } from './cloze';
import { normalizeDeckName } from './decks';
import { messages } from './messages';
import { err, ok } from './result';

// ---------- primitive guards ----------

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isArray(v: unknown): v is readonly unknown[] {
  return Array.isArray(v);
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim() !== '';
}

function isTimestamp(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function isBox(v: unknown): v is Box {
  return v === 1 || v === 2 || v === 3 || v === 4 || v === 5;
}

function isOutcome(v: unknown): v is AnswerOutcome {
  return v === 'correct' || v === 'wrong' || v === 'timeout';
}

function parseJson(text: string, error: string): Result<unknown> {
  try {
    const value: unknown = JSON.parse(text);
    return ok(value);
  } catch {
    return err(error);
  }
}

/** Parses every item, or reports the index of the first one that is invalid. */
function parseEvery<T>(
  items: readonly unknown[],
  parse: (v: unknown) => T | null,
): { ok: true; items: T[] } | { ok: false; index: number } {
  const parsed: T[] = [];
  for (const [index, item] of items.entries()) {
    const value = parse(item);
    if (value === null) return { ok: false, index };
    parsed.push(value);
  }
  return { ok: true, items: parsed };
}

// ---------- item parsers (shared by load and import) ----------
// Each one builds a fresh object from checked fields, so unknown fields are dropped.

export function parseDeck(v: unknown): Deck | null {
  if (!isRecord(v)) return null;
  const { id, name, createdAt } = v;
  if (!isNonEmptyString(id) || !isNonEmptyString(name) || !isTimestamp(createdAt)) return null;
  return { id, name: name.trim(), createdAt };
}

export function parseCard(v: unknown): Flashcard | null {
  if (!isRecord(v)) return null;
  const { id, deckId, box, nextReviewAt, createdAt } = v;
  if (
    !isNonEmptyString(id) ||
    !isNonEmptyString(deckId) ||
    !isBox(box) ||
    !isTimestamp(nextReviewAt) ||
    !isTimestamp(createdAt)
  ) {
    return null;
  }
  const base = { id, deckId, box, nextReviewAt, createdAt };

  if (v.kind === 'basic') {
    const { question, answer } = v;
    if (!isNonEmptyString(question) || !isNonEmptyString(answer)) return null;
    return { ...base, kind: 'basic', question, answer };
  }
  if (v.kind === 'cloze') {
    const { noteId, text, clozeAnswer } = v;
    if (
      !isNonEmptyString(noteId) ||
      !isNonEmptyString(text) ||
      !isNonEmptyString(clozeAnswer) ||
      !isValidClozeCard(text, clozeAnswer)
    ) {
      return null;
    }
    return { ...base, kind: 'cloze', noteId, text, clozeAnswer };
  }
  return null;
}

export function parseSettings(v: unknown): Settings | null {
  if (!isRecord(v)) return null;
  const { intervalUnit } = v;
  if (intervalUnit !== 'day' && intervalUnit !== 'minute') return null;
  return { intervalUnit };
}

function parseAnswer(v: unknown): SessionAnswer | null {
  if (!isRecord(v)) return null;
  const { cardId, outcome, answeredAt, prevBox, prevNextReviewAt, nextReviewAt } = v;
  if (
    !isNonEmptyString(cardId) ||
    !isOutcome(outcome) ||
    !isTimestamp(answeredAt) ||
    !isBox(prevBox) ||
    !isTimestamp(prevNextReviewAt) ||
    !isTimestamp(nextReviewAt)
  ) {
    return null;
  }
  return { cardId, outcome, answeredAt, prevBox, prevNextReviewAt, nextReviewAt };
}

export function parseSession(v: unknown): StudySession | null {
  if (!isRecord(v)) return null;
  const { id, deckId, timed, startedAt, endedAt, queue, answers } = v;
  if (
    !isNonEmptyString(id) ||
    !isNonEmptyString(deckId) ||
    typeof timed !== 'boolean' ||
    !isTimestamp(startedAt) ||
    !(endedAt === null || isTimestamp(endedAt)) ||
    !isArray(queue) ||
    !queue.every(isNonEmptyString) ||
    !isArray(answers)
  ) {
    return null;
  }
  const parsedAnswers = parseEvery(answers, parseAnswer);
  if (!parsedAnswers.ok) return null;
  return { id, deckId, timed, startedAt, endedAt, queue, answers: parsedAnswers.items };
}

// ---------- load mode (localStorage): keep what is valid, report the rest ----------

function loadDecks(raw: readonly unknown[]): { decks: Deck[]; dropped: number } {
  const decks: Deck[] = [];
  const ids = new Set<string>();
  const names = new Set<string>();
  for (const item of raw) {
    const deck = parseDeck(item);
    if (deck === null || ids.has(deck.id) || names.has(normalizeDeckName(deck.name))) continue;
    ids.add(deck.id);
    names.add(normalizeDeckName(deck.name));
    decks.push(deck);
  }
  return { decks, dropped: raw.length - decks.length };
}

function loadCards(
  raw: readonly unknown[],
  deckIds: ReadonlySet<string>,
): { cards: Flashcard[]; dropped: number } {
  const cards: Flashcard[] = [];
  const ids = new Set<string>();
  // Cloze siblings must agree with the first card of their note; the others are dropped.
  const siblingOk = createClozeSiblingCheck();
  for (const item of raw) {
    const card = parseCard(item);
    if (card === null || ids.has(card.id) || !deckIds.has(card.deckId) || !siblingOk(card)) continue;
    ids.add(card.id);
    cards.push(card);
  }
  return { cards, dropped: raw.length - cards.length };
}

/** Keeps answers as recorded; filters the queue to existing, unique cards of the session's deck. */
function loadSession(
  raw: unknown,
  deckIds: ReadonlySet<string>,
  cards: readonly Flashcard[],
): { session: StudySession | null; warning: string | null } {
  if (raw === null || raw === undefined) return { session: null, warning: null };
  const session = parseSession(raw);
  if (session === null || !deckIds.has(session.deckId)) {
    return { session: null, warning: messages.sessionDropped };
  }
  const deckCardIds = new Set(cards.filter((c) => c.deckId === session.deckId).map((c) => c.id));
  const queue = [...new Set(session.queue)].filter((id) => deckCardIds.has(id));
  const removed = session.queue.length - queue.length;
  return {
    session: { ...session, queue },
    warning: removed > 0 ? messages.sessionQueueFiltered(removed) : null,
  };
}

/**
 * Parses the raw localStorage value. Never throws.
 * `null` (nothing stored yet) gives empty data with no error.
 */
export function parseStoredData(raw: string | null): LoadResult {
  if (raw === null) return { data: emptyAppData(), warnings: [], error: null };

  const json = parseJson(raw, messages.storedJsonBroken);
  if (!json.ok) return { data: emptyAppData(), warnings: [], error: json.error };

  const root = json.value;
  if (
    !isRecord(root) ||
    root.version !== SCHEMA_VERSION ||
    !isArray(root.decks) ||
    !isArray(root.cards)
  ) {
    return { data: emptyAppData(), warnings: [], error: messages.storedShapeInvalid };
  }

  const warnings: string[] = [];

  const { decks, dropped: droppedDecks } = loadDecks(root.decks);
  if (droppedDecks > 0) warnings.push(messages.droppedDecks(droppedDecks));

  const deckIds = new Set(decks.map((d) => d.id));
  const { cards, dropped: droppedCards } = loadCards(root.cards, deckIds);
  if (droppedCards > 0) warnings.push(messages.droppedCards(droppedCards));

  const parsedSettings = parseSettings(root.settings);
  if (parsedSettings === null) warnings.push(messages.settingsReset);

  const { session, warning } = loadSession(root.session, deckIds, cards);
  if (warning !== null) warnings.push(warning);

  return {
    data: {
      version: SCHEMA_VERSION,
      decks,
      cards,
      settings: parsedSettings ?? DEFAULT_SETTINGS,
      session,
    },
    warnings,
    error: null,
  };
}

// ---------- import mode (JSON file): any problem rejects the whole file ----------

function findDuplicate(values: readonly string[]): string | null {
  const seen = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) return value;
    seen.add(value);
  }
  return null;
}

/** Validates an imported file completely. Never throws. */
export function parseImportFile(text: string): Result<ExportData> {
  const json = parseJson(text, messages.importJsonBroken);
  if (!json.ok) return json;

  const root = json.value;
  if (!isRecord(root)) return err(messages.importShapeInvalid);
  if (root.version !== SCHEMA_VERSION) return err(messages.importVersionMismatch(root.version));
  if (!isArray(root.decks) || !isArray(root.cards)) return err(messages.importShapeInvalid);

  const decks = parseEvery(root.decks, parseDeck);
  if (!decks.ok) return err(messages.importDeckInvalid(decks.index));
  const cards = parseEvery(root.cards, parseCard);
  if (!cards.ok) return err(messages.importCardInvalid(cards.index));

  const duplicateDeckId = findDuplicate(decks.items.map((d) => d.id));
  if (duplicateDeckId !== null) return err(messages.importDuplicateDeckId(duplicateDeckId));

  const duplicateCardId = findDuplicate(cards.items.map((c) => c.id));
  if (duplicateCardId !== null) return err(messages.importDuplicateCardId(duplicateCardId));

  const duplicateName = findDuplicate(decks.items.map((d) => normalizeDeckName(d.name)));
  if (duplicateName !== null) {
    const deck = decks.items.find((d) => normalizeDeckName(d.name) === duplicateName);
    return err(messages.importDuplicateDeckName(deck?.name ?? duplicateName));
  }

  const deckIds = new Set(decks.items.map((d) => d.id));
  const orphanIndex = cards.items.findIndex((c) => !deckIds.has(c.deckId));
  if (orphanIndex !== -1) return err(messages.importCardDeckMissing(orphanIndex));

  const siblingOk = createClozeSiblingCheck();
  const mismatchIndex = cards.items.findIndex((c) => !siblingOk(c));
  if (mismatchIndex !== -1) return err(messages.importClozeNoteMismatch(mismatchIndex));

  return ok({ version: SCHEMA_VERSION, decks: decks.items, cards: cards.items });
}
