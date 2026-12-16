import { formatNumber } from '../logic/format';
import { Badge } from './Badge';
import styles from './ProgressLine.module.css';

interface Props {
  /** Word before the position, e.g. «کارت» or «سوال». */
  label: string;
  position: number;
  total: number;
  correct: number;
  wrong: number;
  /** Optional badge, e.g. «زمان‌دار». */
  badge?: string;
}

/** «کارت N از M · درست · غلط» line shown above a study card or quiz question. */
export function ProgressLine({ label, position, total, correct, wrong, badge }: Props) {
  return (
    <div className={styles.progress}>
      <span>
        {label} {formatNumber(position)} از {formatNumber(total)}
      </span>
      <span className={styles.progressCounts}>
        <span className={styles.correct}>درست: {formatNumber(correct)}</span>
        <span className={styles.wrong}>غلط: {formatNumber(wrong)}</span>
        {badge && <Badge tone="danger">{badge}</Badge>}
      </span>
    </div>
  );
}
