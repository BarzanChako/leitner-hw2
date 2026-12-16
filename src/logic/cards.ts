import type { AppData, BasicCard, Result } from '../types';
import { initialLeitnerState } from './leitner';
import { messages } from './messages';
import { err, ok } from './result';

export interface BasicCardInput {
  question: string;
  answer: string;
}

function validateBasicInput(input: BasicCardInput): Result<BasicCardInput> {
  const question = input.question.trim();
  const answer = input.answer.trim();
  if (question === '') return err(messages.questionEmpty);
  if (answer === '') return err(messages.answerEmpty);
  return ok({ question, answer });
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
