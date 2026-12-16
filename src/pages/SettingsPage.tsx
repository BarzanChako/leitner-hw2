import { PageHeader } from '../components/PageHeader';
import { Panel } from '../components/Panel';
import { useAppData } from '../state/useAppData';
import styles from './SettingsPage.module.css';

export function SettingsPage() {
  const { data, setIntervalUnit } = useAppData();

  return (
    <>
      <PageHeader title="تنظیمات" />
      <Panel as="section">
        <label className={styles.switchRow}>
          <input
            type="checkbox"
            role="switch"
            className={styles.switch}
            checked={data.settings.intervalUnit === 'minute'}
            onChange={(e) => setIntervalUnit(e.target.checked ? 'minute' : 'day')}
          />
          <span className={styles.text}>
            <span className={styles.label}>حالت آزمایشی (دقیقه)</span>
            <span className={styles.hint}>
              فاصله مرورها به‌جای روز بر حسب دقیقه حساب می‌شود. فقط روی پاسخ‌های بعدی اثر دارد.
            </span>
          </span>
        </label>
      </Panel>
    </>
  );
}
