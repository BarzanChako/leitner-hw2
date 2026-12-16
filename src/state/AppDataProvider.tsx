import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { AppData, Result } from '../types';
import { replaceWithImport, setSettings } from '../logic/appData';
import * as cards from '../logic/cards';
import * as decks from '../logic/decks';
import { ok } from '../logic/result';
import * as session from '../logic/session';
import { loadData, saveData } from '../storage/storage';
import { AppDataContext } from './appDataContext';
import type { AppDataContextValue } from './appDataContext';

const NOW_REFRESH_MS = 15_000;

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [loaded] = useState(loadData);
  const [data, setData] = useState<AppData>(loaded.data);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now);
  // Always the latest data, so two actions in the same tick never read stale state.
  const latest = useRef<AppData>(loaded.data);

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

  /** Stores new data in memory and in localStorage. Called only on real changes. */
  const commit = useCallback((next: AppData) => {
    latest.current = next;
    setData(next);
    setNow(Date.now());
    const saved = saveData(next);
    setSaveError(saved.ok ? null : saved.error);
  }, []);

  const run = useCallback(
    (update: (current: AppData) => Result<AppData>): Result<null> => {
      const result = update(latest.current);
      if (!result.ok) return result;
      commit(result.value);
      return ok(null);
    },
    [commit],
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

      startSession: (deckId, timed) =>
        run((d) => session.startSession(d, deckId, timed, crypto.randomUUID(), Date.now())),
      discardAndStartSession: (deckId, timed) =>
        run((d) =>
          session.startSession(session.discardSession(d), deckId, timed, crypto.randomUUID(), Date.now()),
        ),
      answerCard: (cardId, outcome) =>
        run((d) => session.answerCard(d, cardId, outcome, Date.now(), d.settings.intervalUnit)),
      endSession: () => run((d) => session.endSessionEarly(d, Date.now())),
      discardSession: () => {
        commit(session.discardSession(latest.current));
      },

      setIntervalUnit: (intervalUnit) => {
        commit(setSettings(latest.current, { ...latest.current.settings, intervalUnit }));
      },
      importData: (imported) => {
        commit(replaceWithImport(latest.current, imported));
      },
    }),
    [data, now, loaded, saveError, run, commit],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}
