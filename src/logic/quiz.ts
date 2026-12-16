import type { Flashcard, Result } from '../types';
import { getCardAnswer, getCardQuestion } from './cards';
import { getDeckCards } from './decks';
import { messages } from './messages';
import { err, ok } from './result';
import { getSuccessPercent } from './session';

// The quiz works on cards only and never on AppData, so it cannot change boxes or review times.

export interface QuizAnswer {
  cardId: string;
  /** As typed by the user. */
  userAnswer: string;
  correct: boolean;
}

export interface QuizState {
  deckId: string;
  cardIds: readonly string[];
  answers: readonly QuizAnswer[];
}

/** All cards of the deck (due or not), in data order. */
export function startQuiz(cards: readonly Flashcard[], deckId: string): QuizState {
  return { deckId, cardIds: getDeckCards(cards, deckId).map((c) => c.id), answers: [] };
}

/** Id of the card to answer now, or null when the quiz is finished. */
export function getCurrentQuizCardId(state: QuizState): string | null {
  return state.cardIds.at(state.answers.length) ?? null;
}

/** Compares after trimming both sides only (as the assignment says). */
export function isAnswerCorrect(userInput: string, correctAnswer: string): boolean {
  return userInput.trim() === correctAnswer.trim();
}

/** Records the answer for the current card. Any other card id (e.g. a second submit) is rejected. */
export function submitAnswer(
  state: QuizState,
  cards: readonly Flashcard[],
  cardId: string,
  userInput: string,
): Result<QuizState> {
  const currentId = getCurrentQuizCardId(state);
  if (currentId === null) return err(messages.quizFinished);
  if (currentId !== cardId) return err(messages.quizNotCurrentCard);
  const card = cards.find((c) => c.id === cardId);
  if (card === undefined) return err(messages.cardNotFound);

  const answer: QuizAnswer = { cardId, userAnswer: userInput, correct: isAnswerCorrect(userInput, getCardAnswer(card)) };
  return ok({ ...state, answers: [...state.answers, answer] });
}

export interface QuizMistake {
  cardId: string;
  question: string;
  userAnswer: string;
  correctAnswer: string;
}

export interface QuizResult {
  total: number;
  answered: number;
  correct: number;
  wrong: number;
  /** Rounded percentage of correct answers; null if nothing was answered. */
  successPercent: number | null;
  mistakes: QuizMistake[];
}

/** Computed from the state and the cards; a mistake whose card no longer exists is counted but not listed. */
export function getQuizResult(state: QuizState, cards: readonly Flashcard[]): QuizResult {
  const correct = state.answers.filter((a) => a.correct).length;
  const mistakes: QuizMistake[] = [];
  for (const answer of state.answers) {
    if (answer.correct) continue;
    const card = cards.find((c) => c.id === answer.cardId);
    if (card === undefined) continue;
    mistakes.push({
      cardId: card.id,
      question: getCardQuestion(card),
      userAnswer: answer.userAnswer,
      correctAnswer: getCardAnswer(card),
    });
  }
  return {
    total: state.cardIds.length,
    answered: state.answers.length,
    correct,
    wrong: state.answers.length - correct,
    successPercent: getSuccessPercent(correct, state.answers.length),
    mistakes,
  };
}
