import { describe, expect, it } from 'vitest';
import { makeCard, NOW } from '../test/fixtures';
import type { ClozeCard, Flashcard, Result } from '../types';
import { getCurrentQuizCardId, getQuizResult, isAnswerCorrect, startQuiz, submitAnswer } from './quiz';
import type { QuizState } from './quiz';

function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(`expected ok, got: ${result.error}`);
  return result.value;
}

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

const cloze: ClozeCard = {
  ...makeCard({ id: 'z', box: 4, nextReviewAt: NOW + 999 }),
  kind: 'cloze',
  noteId: 'n1',
  text: '[[Tehran]] is the capital of [[Iran]]',
  clozeAnswer: 'Tehran',
};

const cards: Flashcard[] = [
  makeCard({ id: 'a', question: 'apple', answer: 'سیب', box: 2, nextReviewAt: NOW - 1 }),
  makeCard({ id: 'other', deckId: 'd2' }),
  makeCard({ id: 'b', question: 'big cat', answer: 'big cat', box: 5, nextReviewAt: NOW + 1 }),
  cloze,
];

describe('isAnswerCorrect', () => {
  it.each([
    ['سیب', 'سیب', true],
    ['  سیب \n', 'سیب', true],
    ['\tسیب', ' سیب ', true],
    ['big  cat', 'big cat', false],
    ['Big cat', 'big cat', false],
    ['', 'سیب', false],
    ['   ', 'سیب', false],
  ])('%j vs %j → %s', (input, answer, expected) => {
    expect(isAnswerCorrect(input, answer)).toBe(expected);
  });
});

describe('startQuiz', () => {
  it('takes all cards of the deck, due or not, in data order', () => {
    expect(startQuiz(cards, 'd1')).toEqual({ deckId: 'd1', cardIds: ['a', 'b', 'z'], answers: [] });
  });
});

describe('submitAnswer', () => {
  it('records the answer and moves on', () => {
    const state = unwrap(submitAnswer(startQuiz(cards, 'd1'), cards, 'a', ' سیب '));
    expect(state.answers).toEqual([{ cardId: 'a', userAnswer: ' سیب ', correct: true }]);
    expect(getCurrentQuizCardId(state)).toBe('b');
  });

  it('rejects a second submit for the same card and a card that is not current', () => {
    const once = unwrap(submitAnswer(startQuiz(cards, 'd1'), cards, 'a', 'x'));
    expect(submitAnswer(once, cards, 'a', 'x').ok).toBe(false);
    expect(submitAnswer(once, cards, 'z', 'x').ok).toBe(false);
  });

  it('rejects a submit after the last card', () => {
    let state = startQuiz(cards, 'd1');
    for (const id of ['a', 'b', 'z']) state = unwrap(submitAnswer(state, cards, id, ''));
    expect(getCurrentQuizCardId(state)).toBeNull();
    expect(submitAnswer(state, cards, 'z', '').ok).toBe(false);
  });

  it('cloze: the blank text (trimmed) is the correct answer', () => {
    const state: QuizState = { deckId: 'd1', cardIds: ['z'], answers: [] };
    expect(unwrap(submitAnswer(state, cards, 'z', '  Tehran ')).answers[0].correct).toBe(true);
  });
});

describe('getQuizResult', () => {
  it('counts answers and lists each mistake with question, user answer and correct answer', () => {
    let state = startQuiz(cards, 'd1');
    state = unwrap(submitAnswer(state, cards, 'a', 'سیب'));
    state = unwrap(submitAnswer(state, cards, 'b', 'big  cat'));
    state = unwrap(submitAnswer(state, cards, 'z', ''));
    expect(getQuizResult(state, cards)).toEqual({
      total: 3,
      answered: 3,
      correct: 1,
      wrong: 2,
      mistakes: [
        { cardId: 'b', question: 'big cat', userAnswer: 'big  cat', correctAnswer: 'big cat' },
        { cardId: 'z', question: '[...] is the capital of Iran', userAnswer: '', correctAnswer: 'Tehran' },
      ],
    });
  });

  it('a whole quiz leaves every card unchanged', () => {
    const before = structuredClone(cards);
    const frozen = deepFreeze(structuredClone(cards));
    let state = startQuiz(frozen, 'd1');
    for (const id of ['a', 'b', 'z']) state = unwrap(submitAnswer(state, frozen, id, 'wrong'));
    getQuizResult(state, frozen);
    expect(frozen).toEqual(before);
  });
});
