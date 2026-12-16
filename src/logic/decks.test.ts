import { describe, expect, it } from 'vitest';
import { makeCard, makeData, makeDeck, makeSession, NOW, unwrap } from '../test/fixtures';
import { addDeck, deleteDeck, getDeckCards, getDeckCounts, renameDeck } from './decks';

const base = makeData({
  decks: [makeDeck(), makeDeck({ id: 'd2', name: 'Math' })],
  cards: [makeCard(), makeCard({ id: 'c2' }), makeCard({ id: 'c3', deckId: 'd2' })],
});

describe('addDeck', () => {
  it('adds a deck with a trimmed name', () => {
    const data = unwrap(addDeck(base, '  History  ', 'd3', NOW));
    expect(data.decks.at(-1)).toEqual({ id: 'd3', name: 'History', createdAt: NOW });
  });

  it.each([
    ['empty', ''],
    ['whitespace only', '   '],
    ['duplicate, other case', 'eNgLiSh'],
    ['duplicate with spaces', '  math '],
  ])('rejects name (%s)', (_label, name) => {
    expect(addDeck(base, name, 'd3', NOW).ok).toBe(false);
  });
});

describe('renameDeck', () => {
  it('renames with a trimmed name', () => {
    const data = unwrap(renameDeck(base, 'd1', ' Persian '));
    expect(data.decks[0].name).toBe('Persian');
  });

  it('allows changing only the case of its own name', () => {
    const data = unwrap(renameDeck(base, 'd1', 'ENGLISH'));
    expect(data.decks[0].name).toBe('ENGLISH');
  });

  it('rejects another deck’s name, an empty name and a missing deck', () => {
    expect(renameDeck(base, 'd1', 'MATH').ok).toBe(false);
    expect(renameDeck(base, 'd1', '  ').ok).toBe(false);
    expect(renameDeck(base, 'ghost', 'X').ok).toBe(false);
  });
});

describe('deleteDeck', () => {
  it('removes the deck and its cards, keeps other decks’ cards', () => {
    const data = unwrap(deleteDeck(base, 'd1'));
    expect(data.decks.map((d) => d.id)).toEqual(['d2']);
    expect(data.cards.map((c) => c.id)).toEqual(['c3']);
  });

  it('removes the session of the deleted deck', () => {
    const data = unwrap(deleteDeck({ ...base, session: makeSession({ queue: ['c1'] }) }, 'd1'));
    expect(data.session).toBeNull();
  });

  it('keeps the session of another deck', () => {
    const session = makeSession({ deckId: 'd2', queue: ['c3'] });
    const data = unwrap(deleteDeck({ ...base, session }, 'd1'));
    expect(data.session).toEqual(session);
  });

  it('rejects a missing deck', () => {
    expect(deleteDeck(base, 'ghost').ok).toBe(false);
  });
});

describe('getDeckCounts', () => {
  it('counts total and due cards per deck (nextReviewAt === now is due)', () => {
    const cards = [
      makeCard({ id: 'a', nextReviewAt: NOW }),
      makeCard({ id: 'b', nextReviewAt: NOW + 1 }),
      makeCard({ id: 'c', nextReviewAt: NOW - 1 }),
      makeCard({ id: 'd', deckId: 'd2', nextReviewAt: NOW + 1 }),
    ];
    const counts = getDeckCounts(cards, NOW);
    expect(counts.get('d1')).toEqual({ total: 3, due: 2 });
    expect(counts.get('d2')).toEqual({ total: 1, due: 0 });
    expect(counts.get('d3')).toBeUndefined();
  });
});

describe('getDeckCards', () => {
  it('returns only the deck’s cards, in data order', () => {
    expect(getDeckCards(base.cards, 'd1').map((c) => c.id)).toEqual(['c1', 'c2']);
    expect(getDeckCards(base.cards, 'd2').map((c) => c.id)).toEqual(['c3']);
    expect(getDeckCards(base.cards, 'ghost')).toEqual([]);
  });
});
