import { PageHeader } from '../components/PageHeader';
import { Panel } from '../components/Panel';
import { ExportButton } from '../components/settings/ExportButton';
import { ImportSection } from '../components/settings/ImportSection';
import styles from '../components/settings/Settings.module.css';
import { Switch } from '../components/Switch';
import { useAppData } from '../state/useAppData';
import text from '../styles/text.module.css';

export function SettingsPage() {
  const { data, setIntervalUnit } = useAppData();

  return (
    <>
      <PageHeader title="تنظیمات" />

      <Panel as="section">
        <Switch
          label="حالت آزمایشی (دقیقه)"
          hint="فاصله مرورها به‌جای روز بر حسب دقیقه حساب می‌شود. فقط روی پاسخ‌های بعدی اثر دارد."
          checked={data.settings.intervalUnit === 'minute'}
          onChange={(checked) => setIntervalUnit(checked ? 'minute' : 'day')}
        />
      </Panel>

      <Panel as="section" className={styles.stack}>
        <h2>خروجی JSON</h2>
        <p className={text.hint}>
          همه مجموعه‌ها و کارت‌ها (همراه جعبه و زمان مرور) در یک فایل ذخیره می‌شوند. تنظیمات و جلسه
          نیمه‌تمام جزو فایل نیستند.
        </p>
        <div>
          <ExportButton />
        </div>
        {data.decks.length === 0 && <p className={text.hint}>هنوز مجموعه‌ای برای خروجی وجود ندارد.</p>}
      </Panel>

      <Panel as="section" className={styles.stack}>
        <h2>ورود JSON</h2>
        <p className={text.hint}>
          فایل کامل بررسی می‌شود. اگر معتبر نباشد هیچ داده‌ای تغییر نمی‌کند؛ اگر معتبر باشد، بعد از تأیید
          جای همه داده‌های فعلی را می‌گیرد.
        </p>
        <ImportSection />
      </Panel>
    </>
  );
}
