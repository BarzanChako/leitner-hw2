import { createContext } from 'react';
import type { AnswerOutcome, AppData, ExportData, IntervalUnit, Result } from '../types';
import type { BasicCardInput } from '../logic/cards';

export interface AppDataContextValue {
  data: AppData;
  /**
   * Current time for due checks. Refreshed every 15 s, when the tab becomes visible,
   * and on every data change (so a card created just now is already due).
   */
  now: number;
  /** Set when stored data could not be read; the app started with empty data. */
  loadError: string | null;
  /** Items that were dropped or reset while loading. */
  loadWarnings: readonly string[];
  /** Set when the last save to localStorage failed (data is still in memory). */
  saveError: string | null;

  /** Returns the new deck id. */
  addDeck: (name: string) => Result<string>;
  renameDeck: (deckId: string, name: string) => Result<null>;
  deleteDeck: (deckId: string) => Result<null>;
  /** Returns the new card id. */
  addCard: (deckId: string, input: BasicCardInput) => Result<string>;
  editCard: (cardId: string, input: BasicCardInput) => Result<null>;
  /** Deletes the card; a cloze card takes all cards of its note with it. */
  deleteCard: (cardId: string) => Result<null>;
  /** One card per [[blank]] in the text. */
  addClozeNote: (deckId: string, text: string) => Result<null>;
  /** New text for all cards of the note; kept blanks keep their box and review time. */
  editClozeNote: (noteId: string, text: string) => Result<null>;
  /** Fails if an unfinished session exists anywhere or nothing is due. */
  startSession: (deckId: string, timed: boolean) => Result<null>;
  /** Discards the current session and starts a new one in a single change. */
  discardAndStartSession: (deckId: string, timed: boolean) => Result<null>;
  /** Fails unless cardId is the current card of the open session. */
  answerCard: (cardId: string, outcome: AnswerOutcome) => Result<null>;
  endSession: () => Result<null>;
  discardSession: () => void;

  /** Undo/redo of the open normal session (memory only; cleared on reload, end, card delete). */
  canUndo: boolean;
  canRedo: boolean;
  undo: () => Result<null>;
  redo: () => Result<null>;

  setIntervalUnit: (unit: IntervalUnit) => void;
  /** Replaces decks and cards with an already validated file; clears the session. */
  importData: (imported: ExportData) => void;
}

export const AppDataContext = createContext<AppDataContextValue | null>(null);
