import type {
  AnswerOutcome,
  AppData,
  Flashcard,
  IntervalUnit,
  Result,
  SessionAnswer,
  StudySession,
} from '../types';
import { getDeckCards } from './decks';
import { applyAnswer, isDue, nextBox } from './leitner';
import { messages } from './messages';
import { err, ok } from './result';

/** Due cards of a deck, oldest nextReviewAt first; ties by createdAt, then id (deterministic). */
export function getDueCards(
  cards: readonly Flashcard[],
  deckId: string,
  now: number,
): Flashcard[] {
  return getDeckCards(cards, deckId)
    .filter((c) => isDue(c, now))
    .sort(
      (a, b) =>
        a.nextReviewAt - b.nextReviewAt ||
        a.createdAt - b.createdAt ||
        (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    );
}

/** Earliest nextReviewAt among the deck's cards, or null if the deck has no cards. */
export function getNextDueAt(cards: readonly Flashcard[], deckId: string): number | null {
  let earliest: number | null = null;
  for (const card of getDeckCards(cards, deckId)) {
    if (earliest === null || card.nextReviewAt < earliest) earliest = card.nextReviewAt;
  }
  return earliest;
}

/** The session that has not ended yet (at most one in the whole app), or null. */
export function getUnfinishedSession(data: AppData): StudySession | null {
  return data.session !== null && data.session.endedAt === null ? data.session : null;
}

/** True when there is a session that has not ended (in any deck). */
export function hasUnfinishedSession(data: AppData): boolean {
  return getUnfinishedSession(data) !== null;
}

/**
 * Starts a session over the deck's due cards. Fails if any unfinished session exists
 * (only one in the whole app); an ended session (result page) is replaced.
 */
export function startSession(
  data: AppData,
  deckId: string,
  timed: boolean,
  id: string,
  now: number,
): Result<AppData> {
  if (!data.decks.some((d) => d.id === deckId)) return err(messages.deckNotFound);
  if (hasUnfinishedSession(data)) return err(messages.sessionAlreadyOpen);
  const due = getDueCards(data.cards, deckId, now);
  if (due.length === 0) return err(messages.noDueCards);

  const session: StudySession = {
    id,
    deckId,
    timed,
    startedAt: now,
    endedAt: null,
    queue: due.map((c) => c.id),
    answers: [],
  };
  return ok({ ...data, session });
}

/** Removes the session (finished or not). Cards are not touched. */
export function discardSession(data: AppData): AppData {
  return { ...data, session: null };
}

/**
 * Applies a recorded answer: sets the card's box and nextReviewAt, appends the answer,
 * removes the card from the front of the queue, and ends the session when the queue is empty.
 * Shared by answering now and (later) Redo, which re-applies the exact stored answer.
 */
function applySessionAnswer(data: AppData, session: StudySession, answer: SessionAnswer): AppData {
  const correct = answer.outcome === 'correct';
  const cards = data.cards.map((c) =>
    c.id === answer.cardId
      ? { ...c, box: nextBox(answer.prevBox, correct), nextReviewAt: answer.nextReviewAt }
      : c,
  );
  const queue = session.queue.slice(1);
  return {
    ...data,
    cards,
    session: {
      ...session,
      queue,
      answers: [...session.answers, answer],
      endedAt: queue.length === 0 ? answer.answeredAt : null,
    },
  };
}

/**
 * Records an answer for the current card (queue[0]). Any other card id — including a
 * second answer for a card that was just answered — is rejected and nothing changes.
 */
export function answerCard(
  data: AppData,
  cardId: string,
  outcome: AnswerOutcome,
  now: number,
  unit: IntervalUnit,
): Result<AppData> {
  const session = data.session;
  if (session === null || session.endedAt !== null) return err(messages.noOpenSession);
  if (session.queue[0] !== cardId) return err(messages.notCurrentCard);
  if (outcome === 'timeout' && !session.timed) return err(messages.timeoutNotTimed);
  const card = data.cards.find((c) => c.id === cardId);
  if (card === undefined) return err(messages.cardNotFound);

  const updated = applyAnswer(card, outcome === 'correct', now, unit);
  const answer: SessionAnswer = {
    cardId,
    outcome,
    answeredAt: now,
    prevBox: card.box,
    prevNextReviewAt: card.nextReviewAt,
    nextReviewAt: updated.nextReviewAt,
  };
  return ok(applySessionAnswer(data, session, answer));
}

/** The open session, if undo/redo is allowed on it (not ended, not timed). */
function openNormalSession(data: AppData): Result<StudySession> {
  const session = data.session;
  if (session === null || session.endedAt !== null) return err(messages.noOpenSession);
  if (session.timed) return err(messages.undoNotInTimed);
  return ok(session);
}

/**
 * Takes back the last answer: the card gets its previous box and nextReviewAt back and
 * returns to the front of the queue. Only in an open, normal (not timed) session.
 */
export function undoLastAnswer(data: AppData): Result<AppData> {
  const open = openNormalSession(data);
  if (!open.ok) return open;
  const session = open.value;
  const last = session.answers.at(-1);
  if (last === undefined) return err(messages.nothingToUndo);
  if (!data.cards.some((c) => c.id === last.cardId)) return err(messages.cardNotFound);

  return ok({
    ...data,
    cards: data.cards.map((c) =>
      c.id === last.cardId ? { ...c, box: last.prevBox, nextReviewAt: last.prevNextReviewAt } : c,
    ),
    session: {
      ...session,
      queue: [last.cardId, ...session.queue],
      answers: session.answers.slice(0, -1),
    },
  });
}

/**
 * Re-applies an undone answer exactly as it was stored (same answeredAt and nextReviewAt,
 * independent of the current interval setting). The card must be current and unchanged.
 */
export function redoAnswer(data: AppData, answer: SessionAnswer): Result<AppData> {
  const open = openNormalSession(data);
  if (!open.ok) return open;
  const session = open.value;
  if (session.queue[0] !== answer.cardId) return err(messages.redoMismatch);
  const card = data.cards.find((c) => c.id === answer.cardId);
  if (card === undefined) return err(messages.cardNotFound);
  if (card.box !== answer.prevBox || card.nextReviewAt !== answer.prevNextReviewAt) {
    return err(messages.redoMismatch);
  }
  return ok(applySessionAnswer(data, session, answer));
}

/** Ends the open session now. Unanswered cards and the remaining queue stay as they are. */
export function endSessionEarly(data: AppData, now: number): Result<AppData> {
  const session = data.session;
  if (session === null || session.endedAt !== null) return err(messages.noOpenSession);
  return ok({ ...data, session: { ...session, endedAt: now } });
}

export interface SessionStats {
  /** Answered + remaining; used for "card N of total". */
  total: number;
  answered: number;
  correct: number;
  /** Wrong answers including timeouts. */
  wrong: number;
  timeouts: number;
  /** Rounded percentage of correct answers; null if nothing was answered. */
  successPercent: number | null;
  /** endedAt − startedAt; null while the session is running. */
  durationMs: number | null;
  /** Answers that moved the card to another box (box 1 + wrong and box 5 + correct don't). */
  boxChanged: number;
}

/** Rounded percentage of correct answers; null if nothing was answered. Shared by session and quiz. */
export function getSuccessPercent(correct: number, answered: number): number | null {
  return answered === 0 ? null : Math.round((correct / answered) * 100);
}

export function getSessionStats(session: StudySession): SessionStats {
  let correct = 0;
  let timeouts = 0;
  let boxChanged = 0;
  for (const answer of session.answers) {
    const isCorrect = answer.outcome === 'correct';
    if (isCorrect) correct += 1;
    if (answer.outcome === 'timeout') timeouts += 1;
    if (nextBox(answer.prevBox, isCorrect) !== answer.prevBox) boxChanged += 1;
  }
  const answered = session.answers.length;
  return {
    total: answered + session.queue.length,
    answered,
    correct,
    wrong: answered - correct,
    timeouts,
    successPercent: getSuccessPercent(correct, answered),
    durationMs: session.endedAt === null ? null : session.endedAt - session.startedAt,
    boxChanged,
  };
}
