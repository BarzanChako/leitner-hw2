import { useState } from 'react';
import { formatNumber } from '../../logic/format';
import { getSessionStats } from '../../logic/session';
import { useAppData } from '../../state/useAppData';
import type { Result, StudySession } from '../../types';
import { Alert } from '../Alert';
import { Button } from '../Button';
import { ConfirmDialog } from '../ConfirmDialog';
import { Panel } from '../Panel';
import styles from './Study.module.css';
import { StudyCard } from './StudyCard';

interface Props {
  session: StudySession;
}

/** An unfinished session of the current deck: progress, current card, end button. */
export function StudySessionView({ session }: Props) {
  const { data, answerCard, endSession, canUndo, canRedo, undo, redo } = useAppData();
  const [error, setError] = useState<string | null>(null);
  const [confirmingEnd, setConfirmingEnd] = useState(false);

  const stats = getSessionStats(session);
  const currentId = session.queue.at(0);
  const card = data.cards.find((c) => c.id === currentId);

  const show = (result: Result<null>) => setError(result.ok ? null : result.error);
  const finish = () => show(endSession());

  if (card === undefined) {
    return (
      <Panel as="section" className={styles.stack}>
        <p>کارتی در این جلسه باقی نمانده است.</p>
        <div>
          <Button variant="primary" onClick={finish}>
            دیدن نتیجه
          </Button>
        </div>
      </Panel>
    );
  }

  return (
    <section className={styles.stack} aria-label="جلسه مطالعه">
      <div className={styles.progress}>
        <span>
          کارت {formatNumber(stats.answered + 1)} از {formatNumber(stats.total)}
        </span>
        <span className={styles.progressCounts}>
          <span className={styles.correct}>درست: {formatNumber(stats.correct)}</span>
          <span className={styles.wrong}>غلط: {formatNumber(stats.wrong)}</span>
          {session.timed && <span className={styles.modeBadge}>زمان‌دار</span>}
        </span>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <StudyCard
        key={`${session.answers.length}:${card.id}`}
        card={card}
        timed={session.timed}
        onAnswer={(outcome) => {
          const result = answerCard(card.id, outcome);
          // A timeout for a card that is no longer current (answered at the same moment) is silent.
          if (!result.ok && outcome === 'timeout') return;
          show(result);
        }}
      />

      <div className={styles.footer}>
        {session.timed ? (
          <span />
        ) : (
          <div className={styles.footerGroup}>
            <Button size="small" disabled={!canUndo} onClick={() => show(undo())}>
              بازگردانی
            </Button>
            <Button size="small" disabled={!canRedo} onClick={() => show(redo())}>
              انجام دوباره
            </Button>
          </div>
        )}
        <Button size="small" onClick={() => setConfirmingEnd(true)}>
          پایان جلسه
        </Button>
      </div>

      <ConfirmDialog
        open={confirmingEnd}
        title="پایان جلسه"
        confirmLabel="پایان جلسه"
        onConfirm={() => {
          setConfirmingEnd(false);
          finish();
        }}
        onCancel={() => setConfirmingEnd(false)}
      >
        <p>
          {formatNumber(session.queue.length)} کارت پاسخ‌داده‌نشده بدون تغییر باقی می‌مانند و نتیجه
          جلسه نمایش داده می‌شود.
        </p>
      </ConfirmDialog>
    </section>
  );
}
