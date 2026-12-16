import { useState } from 'react';
import { useAppData } from '../state/useAppData';
import { Alert } from './Alert';
import styles from './Layout.module.css';

/** Load error, load warnings (dismissible) and save error from the data provider. */
export function StatusBanners() {
  const { loadError, loadWarnings, saveError } = useAppData();
  const [loadErrorDismissed, setLoadErrorDismissed] = useState(false);
  const [dismissedWarnings, setDismissedWarnings] = useState<ReadonlySet<number>>(new Set());

  return (
    <div className={styles.banners}>
      {saveError && <Alert variant="error">{saveError}</Alert>}
      {loadError && !loadErrorDismissed && (
        <Alert variant="error" onDismiss={() => setLoadErrorDismissed(true)}>
          {loadError}
        </Alert>
      )}
      {loadWarnings.map((warning, index) =>
        dismissedWarnings.has(index) ? null : (
          <Alert
            key={index}
            variant="warning"
            onDismiss={() => setDismissedWarnings((prev) => new Set(prev).add(index))}
          >
            {warning}
          </Alert>
        ),
      )}
    </div>
  );
}
