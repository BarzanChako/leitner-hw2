import type { ReactNode } from 'react';
import styles from './Alert.module.css';

interface Props {
  variant: 'error' | 'warning' | 'success';
  children: ReactNode;
  onDismiss?: () => void;
}

export function Alert({ variant, children, onDismiss }: Props) {
  return (
    <div className={`${styles.alert} ${styles[variant]}`} role={variant === 'error' ? 'alert' : 'status'}>
      <p className={styles.message}>{children}</p>
      {onDismiss && (
        <button type="button" className={styles.dismiss} onClick={onDismiss} aria-label="بستن">
          ×
        </button>
      )}
    </div>
  );
}
