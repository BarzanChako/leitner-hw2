import { emptyAppData } from '../logic/appData';
import type { AppData, BasicCard, Deck, Flashcard, Result, StudySession } from '../types';

export const NOW = Date.UTC(2026, 0, 1, 12, 0, 0);
export const DAY = 86_400_000;
export const MINUTE = 60_000;

/** The value of an ok result; fails the test with the error message otherwise. */
export function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(`expected ok, got: ${result.error}`);
  return result.value;
}

export function findCard(data: AppData, id: string): Flashcard | undefined {
  return data.cards.find((c) => c.id === id);
}

export function makeDeck(overrides: Partial<Deck> = {}): Deck {
  return { id: 'd1', name: 'English', createdAt: NOW, ...overrides };
}

export function makeCard(overrides: Partial<BasicCard> = {}): BasicCard {
  return {
    id: 'c1',
    deckId: 'd1',
    kind: 'basic',
    question: 'apple',
    answer: 'سیب',
    box: 1,
    nextReviewAt: NOW,
    createdAt: NOW,
    ...overrides,
  };
}

export function makeSession(overrides: Partial<StudySession> = {}): StudySession {
  return {
    id: 's1',
    deckId: 'd1',
    timed: false,
    startedAt: NOW,
    endedAt: null,
    queue: [],
    answers: [],
    ...overrides,
  };
}

export function makeData(overrides: Partial<AppData> = {}): AppData {
  return { ...emptyAppData(), ...overrides };
}
