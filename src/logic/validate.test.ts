import { describe, expect, it } from 'vitest';
import { makeCard, makeData, makeDeck, makeSession, NOW } from '../test/fixtures';
import type { ClozeCard, SessionAnswer } from '../types';
import { emptyAppData, replaceWithImport, toExportData } from './appData';
import { parseImportFile, parseStoredData } from './validate';

const answer: SessionAnswer = {
  cardId: 'c1',
  outcome: 'correct',
  answeredAt: NOW,
  prevBox: 1,
  prevNextReviewAt: NOW - 1,
  nextReviewAt: NOW + 2 * 86_400_000,
};

const cloze: ClozeCard = {
  id: 'z1',
  deckId: 'd1',
  kind: 'cloze',
  noteId: 'n1',
  text: 'The [[sun]] is a star',
  clozeAnswer: 'sun',
  box: 3,
  nextReviewAt: NOW,
  createdAt: NOW,
};

const fullData = makeData({
  decks: [makeDeck(), makeDeck({ id: 'd2', name: 'Math' })],
  cards: [makeCard(), makeCard({ id: 'c2', box: 4 }), cloze],
  settings: { intervalUnit: 'minute' },
  session: makeSession({ queue: ['c2'], answers: [answer] }),
});

/** A stored JSON string built from plain objects, so invalid items can be written. */
function stored(overrides: Record<string, unknown>): string {
  return JSON.stringify({ ...emptyAppData(), decks: [makeDeck()], ...overrides });
}

describe('parseStoredData (load mode)', () => {
  it('nothing stored → empty data, no error, no warnings', () => {
    expect(parseStoredData(null)).toEqual({ data: emptyAppData(), warnings: [], error: null });
  });

  it('valid data round-trips unchanged', () => {
    const result = parseStoredData(JSON.stringify(fullData));
    expect(result).toEqual({ data: fullData, warnings: [], error: null });
  });

  it('broken JSON → empty data and an error', () => {
    const result = parseStoredData('{"decks": [');
    expect(result.data).toEqual(emptyAppData());
    expect(result.error).not.toBeNull();
  });

  it.each([
    ['an array', '[]'],
    ['a string', '"hello"'],
    ['wrong version', JSON.stringify({ ...emptyAppData(), version: 2 })],
    ['decks not an array', JSON.stringify({ ...emptyAppData(), decks: {} })],
    ['cards missing', JSON.stringify({ version: 1, decks: [] })],
  ])('wrong top-level shape (%s) → empty data and an error', (_label, raw) => {
    const result = parseStoredData(raw);
    expect(result.data).toEqual(emptyAppData());
    expect(result.error).not.toBeNull();
  });

  it('drops a card without box and keeps the rest, with a warning', () => {
    const noBox = { ...makeCard({ id: 'bad' }), box: undefined };
    const result = parseStoredData(stored({ cards: [makeCard(), noBox] }));
    expect(result.error).toBeNull();
    expect(result.data.cards.map((c) => c.id)).toEqual(['c1']);
    expect(result.warnings).toHaveLength(1);
  });

  it('drops a card in box 7, with a warning', () => {
    const result = parseStoredData(stored({ cards: [makeCard(), { ...makeCard({ id: 'bad' }), box: 7 }] }));
    expect(result.data.cards.map((c) => c.id)).toEqual(['c1']);
    expect(result.warnings).toHaveLength(1);
  });

  it('drops a card whose deck does not exist', () => {
    const result = parseStoredData(stored({ cards: [makeCard(), makeCard({ id: 'c2', deckId: 'ghost' })] }));
    expect(result.data.cards.map((c) => c.id)).toEqual(['c1']);
    expect(result.warnings).toHaveLength(1);
  });

  it('drops invalid and duplicate decks (empty name, same id, same name in other case)', () => {
    const result = parseStoredData(
      stored({
        decks: [
          makeDeck(),
          makeDeck({ id: 'd2', name: '   ' }),
          makeDeck({ name: 'Other' }),
          makeDeck({ id: 'd3', name: 'ENGLISH' }),
          makeDeck({ id: 'd4', name: 'Math' }),
        ],
      }),
    );
    expect(result.data.decks.map((d) => d.id)).toEqual(['d1', 'd4']);
    expect(result.warnings).toHaveLength(1);
  });

  it('drops a session whose deck does not exist', () => {
    const result = parseStoredData(stored({ session: makeSession({ deckId: 'ghost' }) }));
    expect(result.data.session).toBeNull();
    expect(result.warnings).toHaveLength(1);
  });

  it('filters the session queue to existing cards but keeps answers', () => {
    const result = parseStoredData(
      stored({
        cards: [makeCard()],
        session: makeSession({ queue: ['c1', 'gone'], answers: [{ ...answer, cardId: 'deleted' }] }),
      }),
    );
    expect(result.data.session?.queue).toEqual(['c1']);
    expect(result.data.session?.answers).toEqual([{ ...answer, cardId: 'deleted' }]);
    expect(result.warnings).toHaveLength(1);
  });

  it('invalid settings fall back to defaults, with a warning', () => {
    const result = parseStoredData(stored({ settings: { intervalUnit: 'hour' } }));
    expect(result.data.settings).toEqual({ intervalUnit: 'day' });
    expect(result.warnings).toHaveLength(1);
  });

  it('drops a cloze card whose text lacks its blank or is not valid cloze text', () => {
    const result = parseStoredData(
      stored({
        cards: [
          cloze,
          { ...cloze, id: 'z2', noteId: 'n2', text: 'The moon is a star' },
          { ...cloze, id: 'z3', noteId: 'n3', text: 'The [[sun is a star' },
          { ...cloze, id: 'z4', noteId: 'n4', clozeAnswer: 'moon' },
        ],
      }),
    );
    expect(result.data.cards.map((c) => c.id)).toEqual(['z1']);
    expect(result.warnings).toHaveLength(1);
  });

  it('keeps the first card of a cloze note and drops siblings that disagree with it', () => {
    const text = '[[sun]] and [[moon]]';
    const first = { ...cloze, text };
    const result = parseStoredData(
      stored({
        decks: [makeDeck(), makeDeck({ id: 'd2', name: 'Other' })],
        cards: [
          first,
          { ...first, id: 'ok', clozeAnswer: 'moon' },
          { ...first, id: 'other-text', clozeAnswer: 'moon', text: '[[moon]] and [[sun]]' },
          { ...first, id: 'other-deck', clozeAnswer: 'moon', deckId: 'd2' },
          { ...first, id: 'same-blank' },
        ],
      }),
    );
    expect(result.data.cards.map((c) => c.id)).toEqual(['z1', 'ok']);
    expect(result.warnings).toHaveLength(1);
  });
});

describe('parseImportFile (import mode)', () => {
  const file = (overrides: Record<string, unknown>) =>
    JSON.stringify({ ...toExportData(fullData), ...overrides });

  it('export → import round-trips', () => {
    expect(parseImportFile(JSON.stringify(toExportData(fullData)))).toEqual({
      ok: true,
      value: toExportData(fullData),
    });
  });

  it.each([
    ['broken JSON', '{not json'],
    ['not an object', '[]'],
    ['version mismatch', file({ version: 2 })],
    ['version missing', file({ version: undefined })],
    ['cards not an array', file({ cards: 'x' })],
    ['an invalid card (box 7)', file({ cards: [{ ...makeCard(), box: 7 }] })],
    ['an invalid deck (empty name)', file({ decks: [makeDeck({ name: ' ' })] })],
    ['duplicate deck ids', file({ decks: [makeDeck(), makeDeck({ name: 'Other' })], cards: [] })],
    ['duplicate card ids', file({ cards: [makeCard(), makeCard({ question: 'other' })] })],
    [
      'duplicate deck names (case-insensitive)',
      file({ decks: [makeDeck(), makeDeck({ id: 'd2', name: ' english ' })], cards: [] }),
    ],
    ['a card whose deck is missing', file({ cards: [makeCard({ deckId: 'ghost' })] })],
    ['a cloze card without its blank', file({ cards: [{ ...cloze, clozeAnswer: 'moon' }] })],
    [
      'cloze siblings with different texts',
      file({ cards: [cloze, { ...cloze, id: 'z2', text: 'The [[sun]] is hot' }] }),
    ],
  ])('rejects %s with a message', (_label, text) => {
    const result = parseImportFile(text);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).not.toBe('');
  });
});

describe('replaceWithImport', () => {
  it('replaces decks and cards, keeps settings and clears the session', () => {
    const imported = toExportData(
      makeData({ decks: [makeDeck({ id: 'new', name: 'New' })], cards: [] }),
    );
    const result = replaceWithImport(fullData, imported);
    expect(result).toEqual({
      ...fullData,
      decks: imported.decks,
      cards: [],
      settings: { intervalUnit: 'minute' },
      session: null,
    });
  });
});
