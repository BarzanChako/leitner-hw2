/** Time per card in timed mode. */
export const CARD_TIME_MS = 15_000;
/** The visual warning starts when this much time is left. */
export const WARNING_MS = 5_000;

/** Milliseconds left until the deadline, never negative. */
export function getRemainingMs(deadline: number, now: number): number {
  return Math.max(0, deadline - now);
}

/** Whole seconds to display: 15 at the start, 1 during the last second. */
export function getDisplaySeconds(remainingMs: number): number {
  return Math.ceil(remainingMs / 1000);
}

/** True during the last WARNING_MS (but not after time is up). */
export function isWarningTime(remainingMs: number): boolean {
  return remainingMs > 0 && remainingMs <= WARNING_MS;
}

export function isTimeUp(remainingMs: number): boolean {
  return remainingMs <= 0;
}

/** Share of the card's time that is left, from 1 (start) to 0 (time up); used for the timer bar. */
export function getRemainingRatio(remainingMs: number): number {
  return Math.min(1, Math.max(0, remainingMs / CARD_TIME_MS));
}
