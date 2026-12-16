import { emptyAppData } from '../logic/appData';
import type { AppData, BasicCard, Deck, StudySession } from '../types';

export const NOW = Date.UTC(2026, 0, 1, 12, 0, 0);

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
