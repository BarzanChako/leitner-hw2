import { describe, expect, it } from 'vitest';
import { makeCard, NOW } from '../test/fixtures';
import type { ClozeCard, Flashcard } from '../types';
import { filterCards, normalizeForSearch, parseStatusFilter, toFilterParams } from './filters';

const cloze: ClozeCard = {
  id: 'cloze',
  deckId: 'd1',
  kind: 'cloze',
  noteId: 'n1',
  text: 'The [[sun]] is a star',
  clozeAnswer: 'sun',
  box: 1,
  nextReviewAt: NOW + 1,
  createdAt: NOW,
};

const cards: Flashcard[] = [
  makeCard({ id: 'apple', question: 'Apple', answer: 'سیب', nextReviewAt: NOW }),
  makeCard({ id: 'book', question: 'کتاب علی', answer: 'Book', nextReviewAt: NOW + 1 }),
  makeCard({ id: 'want', question: 'می‌خواهم', answer: 'I want', nextReviewAt: NOW - 1 }),
  cloze,
];

const ids = (list: readonly Flashcard[]) => list.map((c) => c.id);

describe('normalizeForSearch', () => {
  it.each([
    ['  HeLLo ', 'hello'],
    ['كتاب علي', 'کتاب علی'],
    ['می‌خواهم', 'میخواهم'],
  ])('%s → %s', (input, expected) => {
    expect(normalizeForSearch(input)).toBe(expected);
  });
});

describe('filterCards: search', () => {
  it('matches English case-insensitively in the question and in the answer', () => {
    expect(ids(filterCards(cards, 'APPLE', 'all', NOW))).toEqual(['apple']);
    expect(ids(filterCards(cards, 'book', 'all', NOW))).toEqual(['book']);
  });

  it('treats Arabic ي/ك and Persian ی/ک as the same, both ways', () => {
    expect(ids(filterCards(cards, 'كتاب علي', 'all', NOW))).toEqual(['book']);
    const arabicCard = makeCard({ id: 'ar', question: 'كتاب', answer: 'x' });
    expect(ids(filterCards([arabicCard], 'کتاب', 'all', NOW))).toEqual(['ar']);
  });

  it('ignores ZWNJ in the card and in the query', () => {
    expect(ids(filterCards(cards, 'میخواهم', 'all', NOW))).toEqual(['want']);
    const plain = makeCard({ id: 'plain', question: 'میخواهم', answer: 'x' });
    expect(ids(filterCards([plain], 'می‌خواهم', 'all', NOW))).toEqual(['plain']);
  });

  it('an empty or whitespace query matches everything', () => {
    expect(ids(filterCards(cards, '', 'all', NOW))).toEqual(ids(cards));
    expect(ids(filterCards(cards, '   ', 'all', NOW))).toEqual(ids(cards));
  });

  it('does not match across question and answer', () => {
    expect(filterCards(cards, 'appleسیب', 'all', NOW)).toEqual([]);
  });

  it('searches cloze cards in the full text without [[ ]], also across the blank', () => {
    expect(ids(filterCards(cards, 'sun is', 'all', NOW))).toEqual(['cloze']);
    expect(filterCards(cards, '[[', 'all', NOW)).toEqual([]);
  });
});

describe('filterCards: status', () => {
  it('due includes nextReviewAt === now; notDue excludes it', () => {
    expect(ids(filterCards(cards, '', 'due', NOW))).toEqual(['apple', 'want']);
    expect(ids(filterCards(cards, '', 'notDue', NOW))).toEqual(['book', 'cloze']);
  });

  it('search and status work together', () => {
    expect(ids(filterCards(cards, 'a', 'due', NOW))).toEqual(['apple', 'want']);
    expect(ids(filterCards(cards, 'a', 'notDue', NOW))).toEqual(['cloze']);
    expect(filterCards(cards, 'book', 'due', NOW)).toEqual([]);
  });
});

describe('parseStatusFilter', () => {
  it.each([
    ['due', 'due'],
    ['notDue', 'notDue'],
    ['all', 'all'],
    [null, 'all'],
    ['weird', 'all'],
  ] as const)('%s → %s', (value, expected) => {
    expect(parseStatusFilter(value)).toBe(expected);
  });
});

describe('toFilterParams', () => {
  it('leaves out default values', () => {
    expect(toFilterParams('', 'all')).toEqual({});
    expect(toFilterParams('سیب', 'due')).toEqual({ q: 'سیب', status: 'due' });
    expect(toFilterParams(' a ', 'all')).toEqual({ q: ' a ' });
  });
});
