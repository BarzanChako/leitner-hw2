import type { ReactNode } from 'react';
import { NotFoundPage } from '../pages/NotFoundPage';
import { useDeckParam } from '../state/useDeckParam';
import type { Deck } from '../types';

interface Props {
  children: (deck: Deck) => ReactNode;
}

/** Renders children with the deck from the URL, or the NotFound page if it doesn't exist. */
export function RequireDeck({ children }: Props) {
  const deck = useDeckParam();
  return deck === null ? <NotFoundPage /> : children(deck);
}
