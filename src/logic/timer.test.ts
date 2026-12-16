import { describe, expect, it } from 'vitest';
import {
  CARD_TIME_MS,
  getDisplaySeconds,
  getRemainingMs,
  getRemainingRatio,
  isTimeUp,
  isWarningTime,
  WARNING_MS,
} from './timer';

const START = 1_000_000;
const DEADLINE = START + CARD_TIME_MS;

describe('timer', () => {
  it('uses 15 s per card and a 5 s warning', () => {
    expect(CARD_TIME_MS).toBe(15_000);
    expect(WARNING_MS).toBe(5_000);
  });

  it.each([
    ['at the start', START, 15_000],
    ['mid-way', START + 9_500, 5_500],
    ['at the deadline', DEADLINE, 0],
    ['past the deadline (clamped)', DEADLINE + 3_000, 0],
  ])('remaining time %s', (_label, now, expected) => {
    expect(getRemainingMs(DEADLINE, now)).toBe(expected);
  });

  it.each([
    [15_000, 15],
    [14_001, 15],
    [14_000, 14],
    [5_000, 5],
    [1, 1],
    [0, 0],
  ])('%i ms left shows %i s', (remaining, seconds) => {
    expect(getDisplaySeconds(remaining)).toBe(seconds);
  });

  it.each([
    [5_001, false],
    [5_000, true],
    [1, true],
    [0, false],
  ])('%i ms left → warning %s', (remaining, expected) => {
    expect(isWarningTime(remaining)).toBe(expected);
  });

  it('time is up only at 0', () => {
    expect(isTimeUp(1)).toBe(false);
    expect(isTimeUp(0)).toBe(true);
  });
});

describe('getRemainingRatio', () => {
  it.each([
    [15_000, 1],
    [7_500, 0.5],
    [0, 0],
    [20_000, 1],
    [-5, 0],
  ])('%i ms left → %s', (remaining, expected) => {
    expect(getRemainingRatio(remaining)).toBe(expected);
  });
});
