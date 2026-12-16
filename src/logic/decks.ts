import type { AppData, Deck, Flashcard, Result } from '../types';
import { removeCards } from './appData';
import { isDue } from './leitner';
import { messages } from './messages';
import { err, ok } from './result';

/** Key used to compare deck names: trimmed, case-insensitive. */
export function normalizeDeckName(name: string): string {
  return name.trim().toLowerCase();
}

/** Returns the trimmed name, or an error if it is empty or used by another deck. */
function validateDeckName(
  decks: readonly Deck[],
  name: string,
  ownId: string | null,
): Result<string> {
  const trimmed = name.trim();
  if (trimmed === '') return err(messages.deckNameEmpty);
  const key = normalizeDeckName(trimmed);
  if (decks.some((d) => d.id !== ownId && normalizeDeckName(d.name) === key)) {
    return err(messages.deckNameDuplicate);
  }
  return ok(trimmed);
}

export function addDeck(data: AppData, name: string, id: string, now: number): Result<AppData> {
  const valid = validateDeckName(data.decks, name, null);
  if (!valid.ok) return valid;
  const deck: Deck = { id, name: valid.value, createdAt: now };
  return ok({ ...data, decks: [...data.decks, deck] });
}

export function renameDeck(data: AppData, deckId: string, name: string): Result<AppData> {
  if (!data.decks.some((d) => d.id === deckId)) return err(messages.deckNotFound);
  const valid = validateDeckName(data.decks, name, deckId);
  if (!valid.ok) return valid;
  return ok({
    ...data,
    decks: data.decks.map((d) => (d.id === deckId ? { ...d, name: valid.value } : d)),
  });
}

/** All cards of a deck, in data (creation) order. */
export function getDeckCards(cards: readonly Flashcard[], deckId: string): Flashcard[] {
  return cards.filter((c) => c.deckId === deckId);
}

/** Deletes the deck, all of its cards, and its session if one is open. */
export function deleteDeck(data: AppData, deckId: string): Result<AppData> {
  if (!data.decks.some((d) => d.id === deckId)) return err(messages.deckNotFound);
  const cardIds = new Set(getDeckCards(data.cards, deckId).map((c) => c.id));
  const withoutCards = removeCards(data, cardIds);
  return ok({
    ...withoutCards,
    decks: data.decks.filter((d) => d.id !== deckId),
    session: data.session?.deckId === deckId ? null : withoutCards.session,
  });
}

export interface DeckCounts {
  total: number;
  due: number;
}

export const NO_CARDS: DeckCounts = { total: 0, due: 0 };

/** Total and due card counts per deck id. Decks without cards are absent (use NO_CARDS). */
export function getDeckCounts(
  cards: readonly Flashcard[],
  now: number,
): ReadonlyMap<string, DeckCounts> {
  const counts = new Map<string, DeckCounts>();
  for (const card of cards) {
    const current = counts.get(card.deckId) ?? NO_CARDS;
    counts.set(card.deckId, {
      total: current.total + 1,
      due: current.due + (isDue(card, now) ? 1 : 0),
    });
  }
  return counts;
}
