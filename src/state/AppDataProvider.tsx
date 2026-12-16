import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { AppData, Result } from '../types';
import { replaceWithImport, setSettings } from '../logic/appData';
import * as cards from '../logic/cards';
import * as cloze from '../logic/cloze';
import * as decks from '../logic/decks';
import { ok } from '../logic/result';
import * as session from '../logic/session';
import * as history from '../logic/undo';
import type { UndoHistory } from '../logic/undo';
import { loadData, saveData } from '../storage/storage';
import { AppDataContext } from './appDataContext';
import type { AppDataContextValue } from './appDataContext';

const NOW_REFRESH_MS = 15_000;
const newId = () => crypto.randomUUID();

interface Change {
  data: AppData;
  history: UndoHistory;
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [loaded] = useState(loadData);
  const [data, setData] = useState<AppData>(loaded.data);
  // Undo/redo history: memory only, never saved (empty again after a reload).
  const [undoHistory, setUndoHistory] = useState<UndoHistory>(history.EMPTY_HISTORY);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now);
  // Always the latest values, so two actions in the same tick never read stale state.
  const latest = useRef<Change>({ data: loaded.data, history: history.EMPTY_HISTORY });

  // Clock for due checks. Each tick reads the real time, so missed ticks don't matter.
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const intervalId = window.setInterval(refresh, NOW_REFRESH_MS);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  /**
   * The only way data changes. Runs a pure update on the latest data and history; on success
   * reconciles the history (clears it when the session ends or a card is removed), stores
   * everything in memory and saves the data to localStorage.
   */
  const apply = useCallback(
    (update: (data: AppData, history: UndoHistory) => Result<Change>): Result<null> => {
      const prev = latest.current;
      const result = update(prev.data, prev.history);
      if (!result.ok) return result;
      const next: Change = {
        data: result.value.data,
        history: history.reconcileHistory(result.value.history, prev.data, result.value.data),
      };
      latest.current = next;
      setData(next.data);
      setUndoHistory(next.history);
      setNow(Date.now());
      const saved = saveData(next.data);
      setSaveError(saved.ok ? null : saved.error);
      return ok(null);
    },
    [],
  );

  /** For updates that only change data. */
  const run = useCallback(
    (update: (current: AppData) => Result<AppData>): Result<null> =>
      apply((d, h) => {
        const result = update(d);
        return result.ok ? ok({ data: result.value, history: h }) : result;
      }),
    [apply],
  );

  const value = useMemo<AppDataContextValue>(
    () => ({
      data,
      now,
      loadError: loaded.error,
      loadWarnings: loaded.warnings,
      saveError,

      addDeck: (name) => {
        const id = crypto.randomUUID();
        const result = run((d) => decks.addDeck(d, name, id, Date.now()));
        return result.ok ? ok(id) : result;
      },
      renameDeck: (deckId, name) => run((d) => decks.renameDeck(d, deckId, name)),
      deleteDeck: (deckId) => run((d) => decks.deleteDeck(d, deckId)),

      addCard: (deckId, input) => {
        const id = crypto.randomUUID();
        const result = run((d) => cards.addBasicCard(d, deckId, input, id, Date.now()));
        return result.ok ? ok(id) : result;
      },
      editCard: (cardId, input) => run((d) => cards.editBasicCard(d, cardId, input)),
      deleteCard: (cardId) => run((d) => cards.deleteCard(d, cardId)),
      addClozeNote: (deckId, text) => run((d) => cloze.addClozeNote(d, deckId, text, newId, Date.now())),
      editClozeNote: (noteId, text) => run((d) => cloze.editClozeNote(d, noteId, text, newId, Date.now())),

      startSession: (deckId, timed) =>
        run((d) => session.startSession(d, deckId, timed, crypto.randomUUID(), Date.now())),
      discardAndStartSession: (deckId, timed) =>
        run((d) =>
          session.startSession(session.discardSession(d), deckId, timed, crypto.randomUUID(), Date.now()),
        ),
      answerCard: (cardId, outcome) =>
        apply((d, h) => {
          const result = session.answerCard(d, cardId, outcome, Date.now(), d.settings.intervalUnit);
          if (!result.ok) return result;
          const sessionId = d.session?.id;
          return ok({
            data: result.value,
            history: sessionId === undefined ? h : history.recordAnswer(h, sessionId),
          });
        }),
      endSession: () => run((d) => session.endSessionEarly(d, Date.now())),
      discardSession: () => {
        run((d) => ok(session.discardSession(d)));
      },

      canUndo: history.canUndo(undoHistory, data.session),
      canRedo: history.canRedo(undoHistory, data.session),
      undo: () => apply(history.undo),
      redo: () => apply(history.redo),

      setIntervalUnit: (intervalUnit) => {
        run((d) => ok(setSettings(d, { ...d.settings, intervalUnit })));
      },
      importData: (imported) => {
        run((d) => ok(replaceWithImport(d, imported)));
      },
    }),
    [data, undoHistory, now, loaded, saveError, run, apply],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}
