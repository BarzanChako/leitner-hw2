import { PageHeader } from '../components/PageHeader';
import { Panel } from '../components/Panel';
import { Switch } from '../components/Switch';
import { useAppData } from '../state/useAppData';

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
    </>
  );
}
