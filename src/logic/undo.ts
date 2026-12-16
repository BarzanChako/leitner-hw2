import type { AppData, Result, SessionAnswer, StudySession } from '../types';
import { messages } from './messages';
import { err, ok } from './result';
import { redoAnswer, undoLastAnswer } from './session';

/**
 * Undo/redo history of the open session. Kept in memory only (never saved), so it is
 * empty after a reload even though `session.answers` survives.
 */
export interface UndoHistory {
  sessionId: string | null;
  /** How many of the latest answers were recorded since page load and can be undone. */
  undoable: number;
  /** Undone answers, most recent last. */
  redo: readonly SessionAnswer[];
}

export const EMPTY_HISTORY: UndoHistory = { sessionId: null, undoable: 0, redo: [] };

interface StudyState {
  data: AppData;
  history: UndoHistory;
}

function isTracked(history: UndoHistory, session: StudySession | null): session is StudySession {
  return (
    session !== null &&
    session.endedAt === null &&
    !session.timed &&
    session.id === history.sessionId
  );
}

export function canUndo(history: UndoHistory, session: StudySession | null): boolean {
  return isTracked(history, session) && history.undoable > 0;
}

export function canRedo(history: UndoHistory, session: StudySession | null): boolean {
  return isTracked(history, session) && history.redo.length > 0;
}

/** After a new answer: one more undoable answer, and the redo stack is cleared. */
export function recordAnswer(history: UndoHistory, sessionId: string): UndoHistory {
  const undoable = history.sessionId === sessionId ? history.undoable : 0;
  return { sessionId, undoable: undoable + 1, redo: [] };
}

export function undo(data: AppData, history: UndoHistory): Result<StudyState> {
  const last = data.session?.answers.at(-1);
  if (!canUndo(history, data.session) || last === undefined) return err(messages.nothingToUndo);
  const result = undoLastAnswer(data);
  if (!result.ok) return result;
  return ok({
    data: result.value,
    history: { ...history, undoable: history.undoable - 1, redo: [...history.redo, last] },
  });
}

export function redo(data: AppData, history: UndoHistory): Result<StudyState> {
  const answer = history.redo.at(-1);
  if (!canRedo(history, data.session) || answer === undefined) return err(messages.nothingToRedo);
  const result = redoAnswer(data, answer);
  if (!result.ok) return result;
  return ok({
    data: result.value,
    history: { ...history, undoable: history.undoable + 1, redo: history.redo.slice(0, -1) },
  });
}

/**
 * Applied after every data change: the history is dropped when the session is gone, ended,
 * timed or replaced, and when any card was removed (Clarification 2). Other changes keep it.
 */
export function reconcileHistory(history: UndoHistory, prev: AppData, next: AppData): UndoHistory {
  if (history === EMPTY_HISTORY) return history;
  if (!isTracked(history, next.session)) return EMPTY_HISTORY;
  const nextIds = new Set(next.cards.map((c) => c.id));
  if (prev.cards.some((c) => !nextIds.has(c.id))) return EMPTY_HISTORY;
  return history;
}
