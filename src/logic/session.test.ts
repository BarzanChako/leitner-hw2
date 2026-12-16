import { describe, expect, it } from 'vitest';
import { DAY, findCard, makeCard, makeData, makeDeck, makeSession, MINUTE, NOW, unwrap } from '../test/fixtures';
import type { AppData, Box, SessionAnswer } from '../types';
import { parseStoredData } from './validate';
import {
  answerCard,
  discardSession,
  endSessionEarly,
  getDueCards,
  getNextDueAt,
  getSessionStats,
  getSuccessPercent,
  getUnfinishedSession,
  startSession,
} from './session';

const base = makeData({
  decks: [makeDeck(), makeDeck({ id: 'd2', name: 'Math' })],
  cards: [
    makeCard({ id: 'late', nextReviewAt: NOW - 10 }),
    makeCard({ id: 'future', nextReviewAt: NOW + 5 * MINUTE }),
    makeCard({ id: 'oldest', nextReviewAt: NOW - 1000, box: 3 }),
    makeCard({ id: 'tie-b', nextReviewAt: NOW - 10, createdAt: NOW - 1 }),
    makeCard({ id: 'now', nextReviewAt: NOW, box: 5 }),
    makeCard({ id: 'other-deck', deckId: 'd2', nextReviewAt: NOW - 5000 }),
  ],
});

const DUE_ORDER = ['oldest', 'tie-b', 'late', 'now'];

function started(data: AppData = base, timed = false): AppData {
  return unwrap(startSession(data, 'd1', timed, 's1', NOW));
}

describe('getDueCards / getNextDueAt', () => {
  it('returns only due cards of the deck, oldest first, ties by createdAt then id', () => {
    expect(getDueCards(base.cards, 'd1', NOW).map((c) => c.id)).toEqual(DUE_ORDER);
  });

  it('breaks a full tie (same nextReviewAt and createdAt) by id', () => {
    const cards = [makeCard({ id: 'b' }), makeCard({ id: 'a' })];
    expect(getDueCards(cards, 'd1', NOW).map((c) => c.id)).toEqual(['a', 'b']);
  });

  it('getNextDueAt gives the earliest review time, or null for a deck without cards', () => {
    const notDue = [makeCard({ id: 'x', nextReviewAt: NOW + 9 }), makeCard({ id: 'y', nextReviewAt: NOW + 3 })];
    expect(getNextDueAt(notDue, 'd1')).toBe(NOW + 3);
    expect(getNextDueAt(notDue, 'd2')).toBeNull();
  });
});

describe('startSession', () => {
  it('queues the due cards in order', () => {
    expect(started().session).toEqual({
      id: 's1',
      deckId: 'd1',
      timed: false,
      startedAt: NOW,
      endedAt: null,
      queue: DUE_ORDER,
      answers: [],
    });
  });

  it('fails when the deck has no due cards', () => {
    const data = makeData({ decks: [makeDeck()], cards: [makeCard({ nextReviewAt: NOW + 1 })] });
    expect(startSession(data, 'd1', false, 's1', NOW).ok).toBe(false);
  });

  it('fails for a missing deck', () => {
    expect(startSession(base, 'ghost', false, 's1', NOW).ok).toBe(false);
  });

  it('allows only one unfinished session in the whole app', () => {
    const data = started();
    expect(startSession(data, 'd1', false, 's2', NOW).ok).toBe(false);
    expect(startSession(data, 'd2', false, 's2', NOW).ok).toBe(false);
  });

  it('replaces an ended session', () => {
    const ended = unwrap(endSessionEarly(started(), NOW + 1));
    const data = unwrap(startSession(ended, 'd2', false, 's2', NOW + 2));
    expect(data.session?.id).toBe('s2');
    expect(data.session?.queue).toEqual(['other-deck']);
  });

  it('discard then start works for another deck', () => {
    const data = unwrap(startSession(discardSession(started()), 'd2', false, 's2', NOW));
    expect(data.session?.deckId).toBe('d2');
  });
});

describe('answerCard', () => {
  it('correct: moves the card up, records the answer, advances the queue', () => {
    const data = unwrap(answerCard(started(), 'oldest', 'correct', NOW + 100, 'day'));
    expect(findCard(data, 'oldest')).toMatchObject({ box: 4, nextReviewAt: NOW + 100 + 8 * DAY });
    expect(data.session?.queue).toEqual(['tie-b', 'late', 'now']);
    expect(data.session?.answers).toEqual([
      {
        cardId: 'oldest',
        outcome: 'correct',
        answeredAt: NOW + 100,
        prevBox: 3,
        prevNextReviewAt: NOW - 1000,
        nextReviewAt: NOW + 100 + 8 * DAY,
      },
    ]);
    expect(data.session?.endedAt).toBeNull();
  });

  it('wrong: sends the card to box 1 with a 1-unit interval (minute mode)', () => {
    const data = unwrap(answerCard(started(), 'oldest', 'wrong', NOW, 'minute'));
    expect(findCard(data, 'oldest')).toMatchObject({ box: 1, nextReviewAt: NOW + MINUTE });
  });

  it('rejects a second answer for the same card and changes nothing', () => {
    const once = unwrap(answerCard(started(), 'oldest', 'correct', NOW, 'day'));
    const twice = answerCard(once, 'oldest', 'wrong', NOW, 'day');
    expect(twice.ok).toBe(false);
    expect(findCard(once, 'oldest')?.box).toBe(4);
  });

  it('rejects a card that is not the current one', () => {
    expect(answerCard(started(), 'late', 'correct', NOW, 'day').ok).toBe(false);
  });

  it('rejects a timeout in a session that is not timed, accepts it in a timed one', () => {
    expect(answerCard(started(), 'oldest', 'timeout', NOW, 'day').ok).toBe(false);
    const data = unwrap(answerCard(started(base, true), 'oldest', 'timeout', NOW, 'day'));
    expect(findCard(data, 'oldest')?.box).toBe(1);
  });

  it('ends the session after the last card and then rejects further answers', () => {
    let data = started();
    for (const id of DUE_ORDER) data = unwrap(answerCard(data, id, 'correct', NOW + 50, 'day'));
    expect(data.session?.queue).toEqual([]);
    expect(data.session?.endedAt).toBe(NOW + 50);
    expect(answerCard(data, 'oldest', 'correct', NOW, 'day').ok).toBe(false);
  });

  it('rejects when there is no session', () => {
    expect(answerCard(base, 'oldest', 'correct', NOW, 'day').ok).toBe(false);
  });
});

describe('endSessionEarly / discardSession', () => {
  it('ends the session and leaves unanswered cards untouched', () => {
    const answered = unwrap(answerCard(started(), 'oldest', 'correct', NOW, 'day'));
    const data = unwrap(endSessionEarly(answered, NOW + 500));
    expect(data.session?.endedAt).toBe(NOW + 500);
    expect(data.session?.queue).toEqual(['tie-b', 'late', 'now']);
    for (const id of ['tie-b', 'late', 'now']) {
      expect(findCard(data, id)).toBe(findCard(base, id));
    }
  });

  it('fails when no session is open', () => {
    expect(endSessionEarly(base, NOW).ok).toBe(false);
    const ended = unwrap(endSessionEarly(started(), NOW));
    expect(endSessionEarly(ended, NOW).ok).toBe(false);
  });

  it('discardSession removes the session without touching cards', () => {
    const data = discardSession(started());
    expect(data.session).toBeNull();
    expect(data.cards).toBe(base.cards);
  });
});

describe('getSessionStats', () => {
  const answer = (prevBox: Box, outcome: SessionAnswer['outcome']): SessionAnswer => ({
    cardId: 'c',
    outcome,
    answeredAt: NOW,
    prevBox,
    prevNextReviewAt: NOW,
    nextReviewAt: NOW,
  });

  it('counts correct, wrong (incl. timeouts), timeouts, percent, duration, box changes', () => {
    const session = makeSession({
      timed: true,
      startedAt: NOW,
      endedAt: NOW + 125_000,
      queue: ['rest'],
      answers: [
        answer(1, 'correct'), // 1 → 2: changed
        answer(5, 'correct'), // 5 → 5: not changed
        answer(1, 'wrong'), //   1 → 1: not changed
        answer(3, 'wrong'), //   3 → 1: changed
        answer(2, 'timeout'), // 2 → 1: changed
        answer(1, 'timeout'), // 1 → 1: not changed
      ],
    });
    expect(getSessionStats(session)).toEqual({
      total: 7,
      answered: 6,
      correct: 2,
      wrong: 4,
      timeouts: 2,
      successPercent: 33,
      durationMs: 125_000,
      boxChanged: 3,
    });
  });

  it('has no percent and no duration for a running session without answers', () => {
    const stats = getSessionStats(makeSession({ queue: ['a', 'b'] }));
    expect(stats).toMatchObject({ total: 2, answered: 0, successPercent: null, durationMs: null });
  });
});

describe('persistence', () => {
  it('a session in progress survives a save/load round-trip', () => {
    let data = started();
    data = unwrap(answerCard(data, 'oldest', 'correct', NOW + 10, 'day'));
    data = unwrap(answerCard(data, 'tie-b', 'wrong', NOW + 20, 'day'));
    const loaded = parseStoredData(JSON.stringify(data));
    expect(loaded.error).toBeNull();
    expect(loaded.warnings).toEqual([]);
    expect(loaded.data).toEqual(data);
    expect(loaded.data.session?.queue[0]).toBe('late');
  });
});

describe('getUnfinishedSession / getSuccessPercent', () => {
  it('returns the session only while it has not ended', () => {
    const running = started();
    expect(getUnfinishedSession(running)).toBe(running.session);
    expect(getUnfinishedSession(unwrap(endSessionEarly(running, NOW + 1)))).toBeNull();
    expect(getUnfinishedSession(base)).toBeNull();
  });

  it.each([
    [0, 0, null],
    [0, 3, 0],
    [1, 3, 33],
    [2, 3, 67],
    [3, 3, 100],
  ])('%i of %i correct → %s', (correct, answered, expected) => {
    expect(getSuccessPercent(correct, answered)).toBe(expected);
  });
});
