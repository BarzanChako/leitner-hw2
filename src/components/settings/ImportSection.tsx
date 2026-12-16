import { useId, useState } from 'react';
import { formatNumber } from '../../logic/format';
import { messages } from '../../logic/messages';
import { hasUnfinishedSession } from '../../logic/session';
import { parseImportFile } from '../../logic/validate';
import { useAppData } from '../../state/useAppData';
import type { ExportData } from '../../types';
import { Alert } from '../Alert';
import { ConfirmDialog } from '../ConfirmDialog';
import styles from './Settings.module.css';

type ImportState =
  | { kind: 'idle' }
  | { kind: 'reading' }
  | { kind: 'error'; message: string }
  | { kind: 'confirm'; file: ExportData }
  | { kind: 'done'; decks: number; cards: number };

/** Choose a JSON file → validate fully → confirm replacing all data → import. */
export function ImportSection() {
  const { data, importData } = useAppData();
  const [state, setState] = useState<ImportState>({ kind: 'idle' });
  const inputId = useId();

  const readFile = async (input: HTMLInputElement) => {
    const file = input.files?.item(0) ?? null;
    // Reset so choosing the same file again triggers a change event.
    input.value = '';
    if (file === null) return;

    setState({ kind: 'reading' });
    let text: string;
    try {
      text = await file.text();
    } catch {
      setState({ kind: 'error', message: messages.importReadFailed });
      return;
    }
    const result = parseImportFile(text);
    setState(result.ok ? { kind: 'confirm', file: result.value } : { kind: 'error', message: result.error });
  };

  const pending = state.kind === 'confirm' ? state.file : null;

  return (
    <div className={styles.stack}>
      <div className={styles.fileField}>
        <label htmlFor={inputId}>انتخاب فایل JSON</label>
        <input
          id={inputId}
          type="file"
          accept=".json,application/json"
          disabled={state.kind === 'reading'}
          onChange={(e) => void readFile(e.currentTarget)}
        />
      </div>

      {state.kind === 'reading' && (
        <p className={styles.loading} role="status">
          در حال خواندن فایل…
        </p>
      )}
      {state.kind === 'error' && (
        <Alert variant="error" onDismiss={() => setState({ kind: 'idle' })}>
          {state.message} داده‌های فعلی تغییری نکردند.
        </Alert>
      )}
      {state.kind === 'done' && (
        <Alert variant="success" onDismiss={() => setState({ kind: 'idle' })}>
          ورود انجام شد: {formatNumber(state.decks)} مجموعه و {formatNumber(state.cards)} کارت.
        </Alert>
      )}

      <ConfirmDialog
        open={pending !== null}
        title="جایگزینی همه داده‌ها"
        confirmLabel="جایگزین کن"
        onConfirm={() => {
          if (pending === null) return;
          importData(pending);
          setState({ kind: 'done', decks: pending.decks.length, cards: pending.cards.length });
        }}
        onCancel={() => setState({ kind: 'idle' })}
      >
        {pending && (
          <>
            <p>
              فایل شامل {formatNumber(pending.decks.length)} مجموعه و {formatNumber(pending.cards.length)}{' '}
              کارت است.
            </p>
            <p>
              همه داده‌های فعلی ({formatNumber(data.decks.length)} مجموعه و{' '}
              {formatNumber(data.cards.length)} کارت) با آن جایگزین می‌شوند.
              {hasUnfinishedSession(data) && ' جلسه مطالعه نیمه‌تمام هم حذف می‌شود.'}
            </p>
            <p>تنظیمات تغییری نمی‌کنند.</p>
          </>
        )}
      </ConfirmDialog>
    </div>
  );
}
