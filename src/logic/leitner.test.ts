import { describe, expect, it } from 'vitest';
import type { Box, IntervalUnit, LeitnerState } from '../types';
import { applyAnswer, initialLeitnerState, isDue, nextBox } from './leitner';

const NOW = Date.UTC(2026, 0, 1, 12, 0, 0);

// Written as literals (not imported) so the tests check the PRD table independently.
const UNIT_MS: Record<IntervalUnit, number> = { day: 86_400_000, minute: 60_000 };

// [current box, correct?, expected new box, expected interval in units] — PRD Leitner table.
const TABLE: ReadonlyArray<readonly [Box, boolean, Box, number]> = [
  [1, true, 2, 2],
  [2, true, 3, 4],
  [3, true, 4, 8],
  [4, true, 5, 16],
  [5, true, 5, 16],
  [1, false, 1, 1],
  [2, false, 1, 1],
  [3, false, 1, 1],
  [4, false, 1, 1],
  [5, false, 1, 1],
];

const UNITS: readonly IntervalUnit[] = ['day', 'minute'];

describe.each(UNITS)('Leitner table (%s mode)', (unit) => {
  it.each(TABLE)(
    'box %i, correct=%s → box %i, +%i units',
    (box, correct, expectedBox, units) => {
      const card: LeitnerState = { box, nextReviewAt: NOW - 1 };
      const result = applyAnswer(card, correct, NOW, unit);

      expect(result.box).toBe(expectedBox);
      expect(result.nextReviewAt).toBe(NOW + units * UNIT_MS[unit]);
      expect(nextBox(box, correct)).toBe(expectedBox);
    },
  );
});

describe('applyAnswer', () => {
  it('does not mutate the input and keeps other fields', () => {
    const card = Object.freeze({ id: 'c1', question: 'q', box: 2 as const, nextReviewAt: 5 });
    const result = applyAnswer(card, true, NOW, 'day');

    expect(card).toEqual({ id: 'c1', question: 'q', box: 2, nextReviewAt: 5 });
    expect(result).not.toBe(card);
    expect(result.id).toBe('c1');
    expect(result.question).toBe('q');
  });
});

describe('initialLeitnerState', () => {
  it('puts a new card in box 1, due immediately', () => {
    const state = initialLeitnerState(NOW);

    expect(state).toEqual({ box: 1, nextReviewAt: NOW });
    expect(isDue(state, NOW)).toBe(true);
  });
});

describe('isDue', () => {
  it.each([
    ['earlier', NOW - 1, true],
    ['exactly now', NOW, true],
    ['later', NOW + 1, false],
  ] as const)('nextReviewAt %s (%i) → due: %s', (_label, nextReviewAt, expected) => {
    expect(isDue({ box: 1, nextReviewAt }, NOW)).toBe(expected);
  });
});
