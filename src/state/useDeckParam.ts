import { useParams } from 'react-router';
import type { Deck } from '../types';
import { useAppData } from './useAppData';

/** The deck named by the `:deckId` route param, or null if it doesn't exist. */
export function useDeckParam(): Deck | null {
  const { deckId } = useParams();
  const { data } = useAppData();
  return data.decks.find((d) => d.id === deckId) ?? null;
}
