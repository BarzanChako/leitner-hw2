import { useMemo, useState } from 'react';
import { formatDateTime, formatNumber } from '../../logic/format';
import { getDueCards, getNextDueAt, getSessionStats, getUnfinishedSession } from '../../logic/session';
import { useActionError } from '../../state/useActionError';
import { useAppData } from '../../state/useAppData';
import { useNow } from '../../state/useNow';
import type { Deck } from '../../types';
import { Alert } from '../Alert';
import { Button, ButtonLink } from '../Button';
import { ConfirmDialog } from '../ConfirmDialog';
import { EmptyState } from '../EmptyState';
import { Panel } from '../Panel';
import { Switch } from '../Switch';
import styles from './Study.module.css';

interface Props {
  deck: Deck;
}

/** Start screen: due count and start button, "nothing due", or a conflict with another deck's session. */
export function StudyStart({ deck }: Props) {
  const { data, startSession, discardAndStartSession } = useAppData();
  const now = useNow();
  const dueCount = useMemo(() => getDueCards(data.cards, deck.id, now).length, [data.cards, deck.id, now]);
  const { error, show } = useActionError();
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const [timed, setTimed] = useState(false);

  const unfinished = getUnfinishedSession(data);
  const other = unfinished !== null && unfinished.deckId !== deck.id ? unfinished : null;
  const otherStats = other === null ? null : getSessionStats(other);
  const otherDeckName = data.decks.find((d) => d.id === other?.deckId)?.name ?? '';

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
      <Switch
        label="حالت زمان‌دار (۱۵ ثانیه برای هر کارت)"
        hint="اگر زمان تمام شود، پاسخ غلط ثبت می‌شود. بازگردانی در این حالت غیرفعال است."
        checked={timed}
        onChange={setTimed}
      />

      {other && otherStats ? (
        <>
          <Alert variant="warning">
            یک جلسه نیمه‌تمام در مجموعه «{otherDeckName}» دارید (
            {formatNumber(otherStats.answered)} از {formatNumber(otherStats.total)}{' '}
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
