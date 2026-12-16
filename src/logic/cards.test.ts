import { describe, expect, it } from 'vitest';
import { makeCard, makeData, makeDeck, makeSession, NOW } from '../test/fixtures';
import type { AppData, ClozeCard, Result } from '../types';
import {
  addBasicCard,
  deleteCard,
  editBasicCard,
  getCardAnswer,
  getCardQuestion,
  getCardSearchTexts,
  getCardsDeletedWith,
} from './cards';

function unwrap(result: Result<AppData>): AppData {
  if (!result.ok) throw new Error(`expected ok, got: ${result.error}`);
  return result.value;
}

const base = makeData({
  decks: [makeDeck()],
  cards: [makeCard({ box: 3, nextReviewAt: NOW + 1000 }), makeCard({ id: 'c2' })],
});

describe('addBasicCard', () => {
  it('creates a trimmed card in box 1, due immediately', () => {
    const data = unwrap(addBasicCard(base, 'd1', { question: ' cat ', answer: ' گربه ' }, 'c3', NOW));
    expect(data.cards.at(-1)).toEqual({
      id: 'c3',
      deckId: 'd1',
      kind: 'basic',
      question: 'cat',
      answer: 'گربه',
      box: 1,
      nextReviewAt: NOW,
      createdAt: NOW,
    });
  });

  it.each([
    ['empty question', { question: '  ', answer: 'a' }],
    ['empty answer', { question: 'q', answer: '' }],
  ])('rejects an %s', (_label, input) => {
    expect(addBasicCard(base, 'd1', input, 'c3', NOW).ok).toBe(false);
  });

  it('rejects a missing deck', () => {
    expect(addBasicCard(base, 'ghost', { question: 'q', answer: 'a' }, 'c3', NOW).ok).toBe(false);
  });
});

describe('editBasicCard', () => {
  it('changes text and keeps box and nextReviewAt', () => {
    const data = unwrap(editBasicCard(base, 'c1', { question: ' pear ', answer: 'گلابی' }));
    expect(data.cards[0]).toEqual({
      ...base.cards[0],
      question: 'pear',
      answer: 'گلابی',
      box: 3,
      nextReviewAt: NOW + 1000,
    });
  });

  it('rejects empty fields and a missing card', () => {
    expect(editBasicCard(base, 'c1', { question: '', answer: 'a' }).ok).toBe(false);
    expect(editBasicCard(base, 'ghost', { question: 'q', answer: 'a' }).ok).toBe(false);
  });
});

describe('deleteCard', () => {
  it('removes the card and drops it from the session queue, keeping answers', () => {
    const answers = [
      {
        cardId: 'c1',
        outcome: 'wrong' as const,
        answeredAt: NOW,
        prevBox: 2 as const,
        prevNextReviewAt: NOW,
        nextReviewAt: NOW + 1,
      },
    ];
    const data = unwrap(
      deleteCard({ ...base, session: makeSession({ queue: ['c2', 'c1'], answers }) }, 'c1'),
    );
    expect(data.cards.map((c) => c.id)).toEqual(['c2']);
    expect(data.session?.queue).toEqual(['c2']);
    expect(data.session?.answers).toEqual(answers);
  });

  it('rejects a missing card', () => {
    expect(deleteCard(base, 'ghost').ok).toBe(false);
  });
});

describe('getCardQuestion / getCardAnswer', () => {
  it('uses question/answer for basic cards; cloze shows its blank as [...] and answers the blank', () => {
    const basic = makeCard({ question: 'Q', answer: 'A' });
    const cloze: ClozeCard = {
      ...makeCard(),
      kind: 'cloze',
      noteId: 'n1',
      text: 'The [[sun]] is a star',
      clozeAnswer: 'sun',
    };
    expect([getCardQuestion(basic), getCardAnswer(basic)]).toEqual(['Q', 'A']);
    expect([getCardQuestion(cloze), getCardAnswer(cloze)]).toEqual(['The [...] is a star', 'sun']);
  });
});

describe('getCardSearchTexts', () => {
  it('basic: question and answer separately; cloze: full text without [[ ]]', () => {
    expect(getCardSearchTexts(makeCard({ question: 'Q', answer: 'A' }))).toEqual(['Q', 'A']);
    const cloze: ClozeCard = {
      ...makeCard(),
      kind: 'cloze',
      noteId: 'n1',
      text: '[[Tehran]] is the capital of [[Iran]]',
      clozeAnswer: 'Tehran',
    };
    expect(getCardSearchTexts(cloze)).toEqual(['Tehran is the capital of Iran']);
  });
});

describe('getCardsDeletedWith', () => {
  it('a basic card alone; a cloze card with all cards of its note', () => {
    const basic = makeCard({ id: 'b' });
    const note = (id: string, clozeAnswer: string, noteId = 'n1'): ClozeCard => ({
      ...makeCard({ id }),
      kind: 'cloze',
      noteId,
      text: '[[a]] [[b]]',
      clozeAnswer,
    });
    const cards = [basic, note('z1', 'a'), note('z2', 'b'), note('other', 'a', 'n2')];
    expect(getCardsDeletedWith(cards, basic).map((c) => c.id)).toEqual(['b']);
    expect(getCardsDeletedWith(cards, note('z1', 'a')).map((c) => c.id)).toEqual(['z1', 'z2']);
  });
});
