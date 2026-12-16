import { useMemo, useState } from 'react';
import { formatDateTime, formatNumber } from '../../logic/format';
import { getDueCards, getNextDueAt, getSessionStats } from '../../logic/session';
import { useAppData } from '../../state/useAppData';
import { useNow } from '../../state/useNow';
import type { Deck, Result } from '../../types';
import { Alert } from '../Alert';
import { Button, ButtonLink } from '../Button';
import { ConfirmDialog } from '../ConfirmDialog';
import { EmptyState } from '../EmptyState';
import { Panel } from '../Panel';
import styles from './Study.module.css';

interface Props {
  deck: Deck;
}

/** Start screen: due count and start button, "nothing due", or a conflict with another deck's session. */
export function StudyStart({ deck }: Props) {
  const { data, startSession, discardAndStartSession } = useAppData();
  const now = useNow();
  const dueCount = useMemo(() => getDueCards(data.cards, deck.id, now).length, [data.cards, deck.id, now]);
  const [error, setError] = useState<string | null>(null);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  // Normal mode only for now; the timed-mode choice is added in Step 4b.
  const timed = false;

  const other = data.session?.endedAt === null && data.session.deckId !== deck.id ? data.session : null;
  const otherDeckName = data.decks.find((d) => d.id === other?.deckId)?.name ?? '';

  const show = (result: Result<null>) => setError(result.ok ? null : result.error);

  if (dueCount === 0) {
    const nextDueAt = getNextDueAt(data.cards, deck.id);
    return (
      <EmptyState title={nextDueAt === null ? 'این مجموعه هنوز کارتی ندارد' : 'کارت سررسیده‌ای نیست'}>
        {nextDueAt !== null && <p>مرور بعدی: {formatDateTime(nextDueAt)}</p>}
        <ButtonLink to={`/decks/${deck.id}`}>بازگشت به مجموعه</ButtonLink>
      </EmptyState>
    );
  }

  return (
    <Panel as="section" className={styles.stack}>
      <p>{formatNumber(dueCount)} کارت سررسیده آماده مرور است.</p>
      {error && <Alert variant="error">{error}</Alert>}

      {other ? (
        <>
          <Alert variant="warning">
            یک جلسه نیمه‌تمام در مجموعه «{otherDeckName}» دارید (
            {formatNumber(getSessionStats(other).answered)} از {formatNumber(getSessionStats(other).total)}{' '}
            کارت پاسخ داده شده). فقط یک جلسه نیمه‌تمام می‌تواند وجود داشته باشد.
          </Alert>
          <div className={styles.actions}>
            <ButtonLink to={`/decks/${other.deckId}/study`} variant="primary">
              ادامه آن جلسه
            </ButtonLink>
            <Button variant="danger" onClick={() => setConfirmingDiscard(true)}>
              کنار گذاشتن و شروع این‌جا
            </Button>
          </div>
        </>
      ) : (
        <div className={styles.actions}>
          <Button variant="primary" onClick={() => show(startSession(deck.id, timed))}>
            شروع جلسه
          </Button>
        </div>
      )}

      <ConfirmDialog
        open={confirmingDiscard}
        title="کنار گذاشتن جلسه"
        confirmLabel="کنار بگذار و شروع کن"
        onConfirm={() => {
          setConfirmingDiscard(false);
          show(discardAndStartSession(deck.id, timed));
        }}
        onCancel={() => setConfirmingDiscard(false)}
      >
        <p>
          جلسه نیمه‌تمام مجموعه «{otherDeckName}» کنار گذاشته می‌شود. پاسخ‌هایی که داده‌اید روی
          کارت‌ها ثبت شده‌اند و از بین نمی‌روند.
        </p>
      </ConfirmDialog>
    </Panel>
  );
}
