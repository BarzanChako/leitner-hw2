import { CARD_TIME_MS, getDisplaySeconds, getRemainingRatio, isWarningTime } from '../../logic/timer';
import { formatNumber } from '../../logic/format';
import { useCountdown } from '../../state/useCountdown';
import styles from './Study.module.css';

interface Props {
  onExpire: () => void;
}

/** 15-second countdown for one card. Mounted once per card, so it restarts for each card. */
export function CardTimer({ onExpire }: Props) {
  const remainingMs = useCountdown(CARD_TIME_MS, onExpire);
  const warning = isWarningTime(remainingMs);
  const percent = getRemainingRatio(remainingMs) * 100;

  return (
    <div className={warning ? `${styles.timer} ${styles.timerWarning}` : styles.timer}>
      <div className={styles.timerRow}>
        <span role="timer" aria-label="زمان باقی‌مانده">
          {formatNumber(getDisplaySeconds(remainingMs))} ثانیه
        </span>
        {/* Announced once when it appears, not every second. */}
        <span aria-live="polite" className={styles.timerText}>
          {warning ? 'زمان رو به پایان است!' : ''}
        </span>
      </div>
      <div className={styles.timerTrack} aria-hidden="true">
        <div className={styles.timerBar} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
