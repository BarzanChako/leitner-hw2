import type { Box, IntervalUnit, LeitnerState } from '../types';

const MS_PER_UNIT: Record<IntervalUnit, number> = {
  day: 24 * 60 * 60 * 1000,
  minute: 60 * 1000,
};

/** Review interval (in units) for a card that has just moved into the given box. */
export const BOX_INTERVALS: Record<Box, number> = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 };

const PROMOTE: Record<Box, Box> = { 1: 2, 2: 3, 3: 4, 4: 5, 5: 5 };

/** Box after an answer: correct moves up one (max 5), wrong goes back to 1. */
export function nextBox(box: Box, correct: boolean): Box {
  return correct ? PROMOTE[box] : 1;
}

/** Interval in milliseconds for a card now in `box`. */
export function intervalMs(box: Box, unit: IntervalUnit): number {
  return BOX_INTERVALS[box] * MS_PER_UNIT[unit];
}

/** Returns a new card with box and nextReviewAt updated. Does not mutate `card`. */
export function applyAnswer<T extends LeitnerState>(
  card: T,
  correct: boolean,
  now: number,
  unit: IntervalUnit,
): T {
  const box = nextBox(card.box, correct);
  return { ...card, box, nextReviewAt: now + intervalMs(box, unit) };
}

/** Leitner state of a newly created card: box 1, due immediately. */
export function initialLeitnerState(now: number): LeitnerState {
  return { box: 1, nextReviewAt: now };
}

/** A card is due when its review time has been reached. */
export function isDue(card: LeitnerState, now: number): boolean {
  return card.nextReviewAt <= now;
}
