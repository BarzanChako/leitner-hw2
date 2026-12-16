import type { AppData, BasicCard, Flashcard, Result } from '../types';
import { initialLeitnerState } from './leitner';
import { messages } from './messages';
import { err, ok } from './result';

export interface BasicCardInput {
  question: string;
  answer: string;
}

export interface BasicCardFieldErrors {
  question: string | null;
  answer: string | null;
}

/** Per-field errors, so a form can show each one next to its field. */
export function checkBasicInput(input: BasicCardInput): BasicCardFieldErrors {
  return {
    question: input.question.trim() === '' ? messages.questionEmpty : null,
    answer: input.answer.trim() === '' ? messages.answerEmpty : null,
  };
}

function validateBasicInput(input: BasicCardInput): Result<BasicCardInput> {
  const errors = checkBasicInput(input);
  if (errors.question !== null) return err(errors.question);
  if (errors.answer !== null) return err(errors.answer);
  return ok({ question: input.question.trim(), answer: input.answer.trim() });
}

/** Removes cards and drops them from the remaining queue of the open session. */
export function removeCards(data: AppData, cardIds: ReadonlySet<string>): AppData {
  const session = data.session && {
    ...data.session,
    queue: data.session.queue.filter((id) => !cardIds.has(id)),
  };
  return { ...data, cards: data.cards.filter((c) => !cardIds.has(c.id)), session };
}

/** New basic card in box 1, due immediately. */
export function addBasicCard(
  data: AppData,
  deckId: string,
  input: BasicCardInput,
  id: string,
  now: number,
): Result<AppData> {
  if (!data.decks.some((d) => d.id === deckId)) return err(messages.deckNotFound);
  const valid = validateBasicInput(input);
  if (!valid.ok) return valid;

  const card: BasicCard = {
    id,
    deckId,
    kind: 'basic',
    question: valid.value.question,
    answer: valid.value.answer,
    createdAt: now,
    ...initialLeitnerState(now),
  };
  return ok({ ...data, cards: [...data.cards, card] });
}

/** Changes the text only; box and nextReviewAt are kept. */
export function editBasicCard(
  data: AppData,
  cardId: string,
  input: BasicCardInput,
): Result<AppData> {
  const card = data.cards.find((c) => c.id === cardId);
  if (card === undefined) return err(messages.cardNotFound);
  if (card.kind !== 'basic') return err(messages.cardNotBasic);
  const valid = validateBasicInput(input);
  if (!valid.ok) return valid;

  const edited: BasicCard = { ...card, ...valid.value };
  return ok({ ...data, cards: data.cards.map((c) => (c.id === cardId ? edited : c)) });
}

export function deleteCard(data: AppData, cardId: string): Result<AppData> {
  if (!data.cards.some((c) => c.id === cardId)) return err(messages.cardNotFound);
  return ok(removeCards(data, new Set([cardId])));
}

/** Text shown as the card's question. Cloze cards show their raw text until the cloze step. */
export function getCardQuestion(card: Flashcard): string {
  return card.kind === 'basic' ? card.question : card.text;
}

/** Text shown as the card's answer. */
export function getCardAnswer(card: Flashcard): string {
  return card.kind === 'basic' ? card.answer : card.clozeAnswer;
}

/**
 * Texts that search looks in. Basic: question and answer (matched separately).
 * Cloze: the full text without the [[ ]] markers (Clarification 3).
 */
export function getCardSearchTexts(card: Flashcard): string[] {
  return card.kind === 'basic' ? [card.question, card.answer] : [card.text.replace(/\[\[|\]\]/g, '')];
}
