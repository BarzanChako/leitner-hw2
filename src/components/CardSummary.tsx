import { Link } from 'react-router';
import { getCardAnswer, getCardQuestion } from '../logic/cards';
import { formatDateTime, formatNumber } from '../logic/format';
import { isDue } from '../logic/leitner';
import type { Deck, Flashcard } from '../types';
import { Badge } from './Badge';
import styles from './List.module.css';

interface Props {
  card: Flashcard;
  now: number;
  /** When given, the deck name is shown as a link (used on the all-cards page). */
  deck?: Deck;
}

/** Question, answer, deck, box and due status of one card. */
export function CardSummary({ card, now, deck }: Props) {
  return (
    <div className={styles.content}>
      <p className={styles.title} dir="auto">
        {getCardQuestion(card)}
      </p>
      <p dir="auto">{getCardAnswer(card)}</p>
      <p className={styles.meta}>
        {deck && (
          <Link to={`/decks/${deck.id}`}>
            <bdi>{deck.name}</bdi>
          </Link>
        )}
        {card.kind === 'cloze' && <Badge tone="neutral">جای خالی</Badge>}
        <span>جعبه {formatNumber(card.box)}</span>
        {isDue(card, now) ? (
          <Badge tone="primary">سررسیده</Badge>
        ) : (
          <span>مرور بعدی: {formatDateTime(card.nextReviewAt)}</span>
        )}
      </p>
    </div>
  );
}
