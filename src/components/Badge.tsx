import type { ReactNode } from 'react';
import styles from './Badge.module.css';

interface Props {
  tone: 'primary' | 'danger' | 'neutral';
  children: ReactNode;
}

/** Small pill label, e.g. «سررسیده», «جای خالی», «زمان‌دار». */
export function Badge({ tone, children }: Props) {
  return <span className={`${styles.badge} ${styles[tone]}`}>{children}</span>;
}
