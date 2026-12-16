import { describe, expect, it } from 'vitest';
import { makeCard, makeData, makeDeck, NOW } from '../test/fixtures';
import type { AppData, Result } from '../types';
import { setSettings } from './appData';
import { deleteCard, editBasicCard } from './cards';
import {
  answerCard,
  discardSession,
  endSessionEarly,
  getSessionStats,
  redoAnswer,
  startSession,
  undoLastAnswer,
} from './session';
import type { UndoHistory } from './undo';
import { canRedo, canUndo, EMPTY_HISTORY, reconcileHistory, recordAnswer, redo, undo } from './undo';

const DAY = 86_400_000;

function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(`expected ok, got: ${result.error}`);
  return result.value;
}

const base = makeData({
  decks: [makeDeck()],
  cards: [
    makeCard({ id: 'a', box: 2, nextReviewAt: NOW - 30 }),
    makeCard({ id: 'b', box: 4, nextReviewAt: NOW - 20 }),
    makeCard({ id: 'c', box: 1, nextReviewAt: NOW - 10 }),
  ],
});

interface State {
  data: AppData;
  history: UndoHistory;
}

function start(timed = false): State {
  return { data: unwrap(startSession(base, 'd1', timed, 's1', NOW)), history: EMPTY_HISTORY };
}

/** Answers the current card the way the provider does (data + history). */
function answer(state: State, outcome: 'correct' | 'wrong', now = NOW + 100): State {
  const cardId = state.data.session?.queue[0] ?? '';
  const data = unwrap(answerCard(state.data, cardId, outcome, now, state.data.settings.intervalUnit));
  const history = reconcileHistory(recordAnswer(state.history, 's1'), state.data, data);
  return { data, history };
}

const card = (data: AppData, id: string) => data.cards.find((c) => c.id === id);

describe('undo', () => {
  it('restores the card, puts it back at the front of the queue and restores stats', () => {
    const s0 = start();
    const s1 = answer(s0, 'correct');
    const s2 = unwrap(undo(s1.data, s1.history));

    expect(card(s2.data, 'a')).toEqual(card(base, 'a'));
    expect(s2.data.session?.queue).toEqual(['a', 'b', 'c']);
    expect(s2.data.session?.answers).toEqual([]);
    expect(getSessionStats(unwrapSession(s2.data))).toEqual(getSessionStats(unwrapSession(s0.data)));
    expect(canUndo(s2.history, s2.data.session)).toBe(false);
    expect(canRedo(s2.history, s2.data.session)).toBe(true);
  });

  it('two undos then two redos give back the same data', () => {
    const s2 = answer(answer(start(), 'correct', NOW + 1), 'wrong', NOW + 2);
    const back = unwrap(undo(...pair(unwrap(undo(s2.data, s2.history)))));
    expect(back.data.session?.queue).toEqual(['a', 'b', 'c']);
    const forward = unwrap(redo(...pair(unwrap(redo(back.data, back.history)))));
    expect(forward.data).toEqual(s2.data);
    expect(forward.history.redo).toEqual([]);
  });
});

describe('redo', () => {
  it('re-applies the exact stored answer even if intervalUnit changed in between', () => {
    const answered = answer(start(), 'correct', NOW + 100); // day mode: a → box 3, +4 days
    const undone = unwrap(undo(answered.data, answered.history));
    const switched = setSettings(undone.data, { intervalUnit: 'minute' });
    const redone = unwrap(redo(switched, undone.history));

    expect(card(redone.data, 'a')).toMatchObject({ box: 3, nextReviewAt: NOW + 100 + 4 * DAY });
    expect(redone.data.session?.answers).toEqual(answered.data.session?.answers);
    expect(redone.data.session?.queue).toEqual(['b', 'c']);
  });

  it('a new answer after undo clears the redo stack', () => {
    const answered = answer(start(), 'correct');
    const undone = unwrap(undo(answered.data, answered.history));
    const again = answer(undone, 'wrong');
    expect(again.history.redo).toEqual([]);
    expect(canRedo(again.history, again.data.session)).toBe(false);
    expect(redo(again.data, again.history).ok).toBe(false);
  });

  it('is rejected when the current card does not match the stored answer', () => {
    const answered = answer(start(), 'correct');
    const stored = answered.data.session?.answers[0];
    if (stored === undefined) throw new Error('no answer');
    // 'a' was answered, so the current card is 'b'.
    expect(redoAnswer(answered.data, stored).ok).toBe(false);
  });
});

describe('rejections', () => {
  it('undo/redo are rejected in a timed session', () => {
    const timed = { data: unwrap(answerCard(start(true).data, 'a', 'correct', NOW, 'day')), history: EMPTY_HISTORY };
    expect(undoLastAnswer(timed.data).ok).toBe(false);
    const history = recordAnswer(EMPTY_HISTORY, 's1');
    expect(canUndo(history, timed.data.session)).toBe(false);
    expect(undo(timed.data, history).ok).toBe(false);
  });

  it('undo/redo are rejected in an ended session', () => {
    const answered = answer(start(), 'correct');
    const ended = unwrap(endSessionEarly(answered.data, NOW + 500));
    expect(undoLastAnswer(ended).ok).toBe(false);
    expect(undo(ended, answered.history).ok).toBe(false);
  });

  it('nothing to undo or redo at the start', () => {
    const s = start();
    expect(undo(s.data, s.history).ok).toBe(false);
    expect(redo(s.data, s.history).ok).toBe(false);
  });

  it('answers from before a reload cannot be undone (history is empty)', () => {
    const answered = answer(start(), 'correct');
    expect(answered.data.session?.answers).toHaveLength(1);
    expect(canUndo(EMPTY_HISTORY, answered.data.session)).toBe(false);
    expect(undo(answered.data, EMPTY_HISTORY).ok).toBe(false);
  });
});

describe('reconcileHistory', () => {
  const answered = answer(start(), 'correct');
  const undone = unwrap(undo(answered.data, answered.history));
  const h = undone.history;

  it('keeps the history on a settings change or a card text edit', () => {
    expect(reconcileHistory(h, undone.data, setSettings(undone.data, { intervalUnit: 'minute' }))).toBe(h);
    const edited = unwrap(editBasicCard(undone.data, 'b', { question: 'new', answer: 'x' }));
    expect(reconcileHistory(h, undone.data, edited)).toBe(h);
  });

  it('clears the history when a card is deleted', () => {
    const deleted = unwrap(deleteCard(undone.data, 'c'));
    expect(reconcileHistory(h, undone.data, deleted)).toEqual(EMPTY_HISTORY);
  });

  it('clears the history when the session ends, is discarded or replaced', () => {
    const ended = unwrap(endSessionEarly(undone.data, NOW + 1));
    expect(reconcileHistory(h, undone.data, ended)).toEqual(EMPTY_HISTORY);
    const discarded = discardSession(undone.data);
    expect(reconcileHistory(h, undone.data, discarded)).toEqual(EMPTY_HISTORY);
    const replaced = unwrap(startSession(discarded, 'd1', false, 's2', NOW + 2));
    expect(reconcileHistory(h, undone.data, replaced)).toEqual(EMPTY_HISTORY);
  });

  it('clears the history when the last answer ends the session', () => {
    let s = start();
    s = answer(answer(answer(s, 'correct'), 'correct'), 'correct');
    expect(s.data.session?.endedAt).not.toBeNull();
    expect(s.history).toEqual(EMPTY_HISTORY);
  });
});

function unwrapSession(data: AppData) {
  if (data.session === null) throw new Error('no session');
  return data.session;
}

function pair(state: State): [AppData, UndoHistory] {
  return [state.data, state.history];
}
