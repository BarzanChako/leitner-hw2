import { useId, useState } from 'react';
import { formatNumber } from '../../logic/format';
import { messages } from '../../logic/messages';
import { hasUnfinishedSession } from '../../logic/session';
import { parseImportFile } from '../../logic/validate';
import { useAppData } from '../../state/useAppData';
import text from '../../styles/text.module.css';
import type { ExportData } from '../../types';
import { Alert } from '../Alert';
import { buttonClass } from '../buttonClass';
import { ConfirmDialog } from '../ConfirmDialog';
import styles from './Settings.module.css';

/** Every state after a file is chosen keeps its name, so it can be shown next to the button. */
type ImportState =
  | { kind: 'idle' }
  | { kind: 'reading'; fileName: string }
  | { kind: 'error'; fileName: string; message: string }
  | { kind: 'confirm'; fileName: string; file: ExportData }
  | { kind: 'done'; fileName: string; decks: number; cards: number };

/** Choose a JSON file → validate fully → confirm replacing all data → import. */
export function ImportSection() {
  const { data, importData } = useAppData();
  const [state, setState] = useState<ImportState>({ kind: 'idle' });
  const inputId = useId();
  const fileNameId = `${inputId}-name`;

  const readFile = async (input: HTMLInputElement) => {
    const file = input.files?.item(0) ?? null;
    // Reset so choosing the same file again triggers a change event.
    input.value = '';
    if (file === null) return;

    const fileName = file.name;
    setState({ kind: 'reading', fileName });
    let text: string;
    try {
      text = await file.text();
    } catch {
      setState({ kind: 'error', fileName, message: messages.importReadFailed });
      return;
    }
    const result = parseImportFile(text);
    setState(
      result.ok
        ? { kind: 'confirm', fileName, file: result.value }
        : { kind: 'error', fileName, message: result.error },
    );
  };

  const confirming = state.kind === 'confirm' ? state : null;
  const pending = confirming?.file ?? null;

  return (
    <div className={styles.stack}>
      <div className={styles.fileField}>
        <input
          id={inputId}
          type="file"
          className={styles.fileInput}
          accept=".json,application/json"
          disabled={state.kind === 'reading'}
          aria-describedby={fileNameId}
          onChange={(e) => void readFile(e.currentTarget)}
        />
        <label htmlFor={inputId} className={buttonClass('secondary', 'md')}>
          انتخاب فایل JSON
        </label>
        <span id={fileNameId} className={`${text.hint} ${styles.fileName}`}>
          {state.kind === 'idle' ? 'فایلی انتخاب نشده است.' : <bdi>{state.fileName}</bdi>}
        </span>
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
          if (confirming === null) return;
          const { file, fileName } = confirming;
          importData(file);
          setState({ kind: 'done', fileName, decks: file.decks.length, cards: file.cards.length });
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
