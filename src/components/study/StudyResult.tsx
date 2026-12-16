import { formatDuration, formatNumber } from '../../logic/format';
import { getSessionStats } from '../../logic/session';
import { useAppData } from '../../state/useAppData';
import type { StudySession } from '../../types';
import { Button, ButtonLink } from '../Button';
import { Panel } from '../Panel';
import styles from './Study.module.css';

interface Props {
  session: StudySession;
}

/** Result of an ended session of the current deck. Stays visible after reload until a new session. */
export function StudyResult({ session }: Props) {
  const { discardSession } = useAppData();
  const stats = getSessionStats(session);

  const items: { label: string; value: string }[] = [
    { label: 'درست', value: formatNumber(stats.correct) },
    { label: 'غلط', value: formatNumber(stats.wrong) },
    {
      label: 'درصد موفقیت',
      value: stats.successPercent === null ? '—' : `${formatNumber(stats.successPercent)}٪`,
    },
    { label: 'مدت جلسه', value: stats.durationMs === null ? '—' : formatDuration(stats.durationMs) },
    { label: 'کارت‌هایی که جعبه‌شان عوض شد', value: formatNumber(stats.boxChanged) },
  ];
  if (session.timed) items.push({ label: 'وقت تمام‌شده', value: formatNumber(stats.timeouts) });

  return (
    <Panel as="section" className={styles.stack}>
      <h2>{session.queue.length > 0 ? 'جلسه زودتر تمام شد' : 'جلسه تمام شد'}</h2>
      <dl className={styles.stats}>
        {items.map((item) => (
          <div key={item.label} className={styles.stat}>
            <dt className={styles.statLabel}>{item.label}</dt>
            <dd className={styles.statValue}>{item.value}</dd>
          </div>
        ))}
      </dl>
      <div className={styles.actions}>
        <ButtonLink to={`/decks/${session.deckId}`}>بازگشت به مجموعه</ButtonLink>
        <Button variant="primary" onClick={discardSession}>
          جلسه جدید
        </Button>
      </div>
    </Panel>
  );
}
