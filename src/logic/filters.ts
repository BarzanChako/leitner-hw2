import type { Flashcard } from '../types';
import { getCardSearchTexts } from './cards';
import { isDue } from './leitner';

export type CardStatusFilter = 'all' | 'due' | 'notDue';

/** Reads the status filter from a URL value; anything unknown means 'all'. */
export function parseStatusFilter(value: string | null): CardStatusFilter {
  return value === 'due' || value === 'notDue' ? value : 'all';
}

/**
 * Normalizes text for matching: lowercase (English), Arabic ي/ك → Persian ی/ک,
 * zero-width non-joiner removed, trimmed.
 */
export function normalizeForSearch(text: string): string {
  return text.toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/‌/g, '').trim();
}

function matchesStatus(card: Flashcard, status: CardStatusFilter, now: number): boolean {
  if (status === 'all') return true;
  return status === 'due' ? isDue(card, now) : !isDue(card, now);
}

/** Cards matching both the search query and the status filter, in their original order. */
export function filterCards(
  cards: readonly Flashcard[],
  query: string,
  status: CardStatusFilter,
  now: number,
): Flashcard[] {
  const needle = normalizeForSearch(query);
  return cards.filter(
    (card) =>
      matchesStatus(card, status, now) &&
      (needle === '' ||
        getCardSearchTexts(card).some((text) => normalizeForSearch(text).includes(needle))),
  );
}

/** URL search params for the filters; default values are left out so the URL stays clean. */
export function toFilterParams(query: string, status: CardStatusFilter): Record<string, string> {
  const params: Record<string, string> = {};
  if (query !== '') params.q = query;
  if (status !== 'all') params.status = status;
  return params;
}
