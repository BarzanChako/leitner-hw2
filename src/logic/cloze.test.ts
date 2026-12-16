import { describe, expect, it } from 'vitest';
import { makeCard, makeData, makeDeck, makeSession, NOW } from '../test/fixtures';
import type { AppData, ClozeCard, Result } from '../types';
import { deleteCard } from './cards';
import {
  addClozeNote,
  editClozeNote,
  getClozeSegments,
  parseCloze,
  renderClozeQuestion,
} from './cloze';
import { messages } from './messages';

function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(`expected ok, got: ${result.error}`);
  return result.value;
}

/** Deterministic id generator: id-1, id-2, ... */
function ids(prefix = 'id') {
  let n = 0;
  return () => `${prefix}-${++n}`;
}

const clozeCards = (data: AppData): ClozeCard[] =>
  data.cards.filter((c): c is ClozeCard => c.kind === 'cloze');

describe('parseCloze', () => {
  it('returns trimmed blanks in order', () => {
    expect(parseCloze('[[ Tehran ]] is the capital of [[Iran]].')).toEqual({ ok: true, value: ['Tehran', 'Iran'] });
  });

  it('treats single brackets as text and blank identity as case-sensitive', () => {
    expect(parseCloze('a [b] c ] [[x]] [[X]]')).toEqual({ ok: true, value: ['x', 'X'] });
  });

  it.each([
    ['no blank', 'just text', messages.clozeNoBlank],
    ['unclosed [[', 'The [[sun is a star', messages.clozeUnclosed],
    ['stray ]]', 'The sun]] is a star', messages.clozeStrayClose],
    ['stray ]] after a blank', '[[sun]] is]] a star', messages.clozeStrayClose],
    ['empty blank', 'The [[   ]] is a star', messages.clozeEmptyBlank],
    ['nested brackets', '[[a [[b]] c]]', messages.clozeNested],
    ['duplicate blank', '[[x]] and [[ x ]]', messages.clozeDuplicate('x')],
  ])('rejects %s', (_label, text, error) => {
    expect(parseCloze(text)).toEqual({ ok: false, error });
  });
});

describe('renderClozeQuestion / getClozeSegments', () => {
  const text = '[[Tehran]] is the capital of [[Iran]].';

  it('hides this blank as [...] and reveals the others without brackets', () => {
    expect(renderClozeQuestion(text, 'Tehran')).toBe('[...] is the capital of Iran.');
    expect(renderClozeQuestion(text, 'Iran')).toBe('Tehran is the capital of [...].');
  });

  it('marks the target blank for highlighting', () => {
    expect(getClozeSegments(text, 'Iran')).toEqual([
      { kind: 'text', text: 'Tehran' },
      { kind: 'text', text: ' is the capital of ' },
      { kind: 'target', text: 'Iran' },
      { kind: 'text', text: '.' },
    ]);
  });
});

const base = makeData({ decks: [makeDeck()], cards: [makeCard({ id: 'basic' })] });
const TEXT = '[[Tehran]] is the capital of [[Iran]] in [[Asia]]';

describe('addClozeNote', () => {
  it('creates one card per blank with the same noteId and text, box 1, due now', () => {
    const data = unwrap(addClozeNote(base, 'd1', `  ${TEXT}  `, ids(), NOW));
    const cards = clozeCards(data);
    expect(cards.map((c) => c.clozeAnswer)).toEqual(['Tehran', 'Iran', 'Asia']);
    for (const card of cards) {
      expect(card).toMatchObject({ deckId: 'd1', noteId: 'id-1', text: TEXT, box: 1, nextReviewAt: NOW, createdAt: NOW });
    }
    expect(new Set(cards.map((c) => c.id)).size).toBe(3);
    expect(data.cards[0]).toBe(base.cards[0]);
  });

  it('rejects invalid text and a missing deck', () => {
    expect(addClozeNote(base, 'd1', 'no blanks', ids(), NOW).ok).toBe(false);
    expect(addClozeNote(base, 'ghost', TEXT, ids(), NOW).ok).toBe(false);
  });
});

describe('editClozeNote', () => {
  // A note whose cards have been studied: Tehran in box 3, Iran in box 5, Asia in box 2.
  const added = unwrap(addClozeNote(base, 'd1', TEXT, ids('c'), NOW));
  const studied: AppData = {
    ...added,
    cards: added.cards.map((c) =>
      c.kind !== 'cloze'
        ? c
        : c.clozeAnswer === 'Tehran'
          ? { ...c, box: 3, nextReviewAt: NOW + 111 }
          : c.clozeAnswer === 'Iran'
            ? { ...c, box: 5, nextReviewAt: NOW + 222 }
            : { ...c, box: 2, nextReviewAt: NOW + 333 },
    ),
  };
  const byAnswer = (data: AppData, answer: string) => clozeCards(data).find((c) => c.clozeAnswer === answer);

  it('keeps remaining blanks, adds new ones and removes deleted ones', () => {
    const newText = '[[Tehran]] is the capital of [[Iran]], near the [[Caspian]]';
    const data = unwrap(editClozeNote(studied, 'c-1', newText, ids('new'), NOW + 1000));

    expect(byAnswer(data, 'Tehran')).toEqual({ ...byAnswer(studied, 'Tehran'), text: newText });
    expect(byAnswer(data, 'Iran')).toEqual({ ...byAnswer(studied, 'Iran'), text: newText });
    expect(byAnswer(data, 'Asia')).toBeUndefined();
    expect(byAnswer(data, 'Caspian')).toMatchObject({
      id: 'new-1',
      noteId: 'c-1',
      deckId: 'd1',
      text: newText,
      box: 1,
      nextReviewAt: NOW + 1000,
    });
    expect(clozeCards(data)).toHaveLength(3);
  });

  it('removes deleted blanks from the session queue', () => {
    const asiaId = byAnswer(studied, 'Asia')?.id ?? '';
    const tehranId = byAnswer(studied, 'Tehran')?.id ?? '';
    const withSession = { ...studied, session: makeSession({ queue: [asiaId, tehranId] }) };
    const data = unwrap(editClozeNote(withSession, 'c-1', '[[Tehran]] only', ids('new'), NOW));
    expect(data.session?.queue).toEqual([tehranId]);
  });

  it('invalid text returns an error and changes nothing', () => {
    const result = editClozeNote(studied, 'c-1', '[[Tehran]] and [[Tehran]]', ids('new'), NOW);
    expect(result).toEqual({ ok: false, error: messages.clozeDuplicate('Tehran') });
  });

  it('rejects a missing note', () => {
    expect(editClozeNote(studied, 'ghost', TEXT, ids('new'), NOW).ok).toBe(false);
  });

  it('deleting one cloze card deletes the whole note', () => {
    const iranId = byAnswer(studied, 'Iran')?.id ?? '';
    const data = unwrap(deleteCard(studied, iranId));
    expect(clozeCards(data)).toEqual([]);
    expect(data.cards.map((c) => c.id)).toEqual(['basic']);
  });
});
