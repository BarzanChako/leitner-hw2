import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { parseCloze } from '../logic/cloze';
import { formatNumber } from '../logic/format';
import type { Result } from '../types';
import { Button } from './Button';
import styles from './Form.module.css';
import { TextField } from './TextField';

interface Props {
  submitLabel: string;
  initialText?: string;
  /** An error result is shown under the field; on success the field resets. */
  onSubmit: (text: string) => Result<unknown>;
  onCancel?: () => void;
  autoFocus?: boolean;
}

/** Cloze text with a live "N cards" preview; used to add and edit a cloze note. */
export function ClozeForm({ submitLabel, initialText = '', onSubmit, onCancel, autoFocus }: Props) {
  const [text, setText] = useState(initialText);
  const [error, setError] = useState<string | null>(null);
  // Live preview only while the text is valid; errors are shown on submit, not while typing.
  const blanks = useMemo(() => parseCloze(text), [text]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const result = onSubmit(text);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    setText(initialText);
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <TextField
        label="متن جای خالی"
        hint="هر عبارت داخل [[ ]] یک جای خالی است. مثال: [[تهران]] پایتخت [[ایران]] است."
        value={text}
        onChange={(value) => {
          setText(value);
          setError(null);
        }}
        error={error}
        multiline
        rows={4}
        autoFocus={autoFocus}
      />
      <p className={styles.preview} aria-live="polite">
        {blanks.ok ? `${formatNumber(blanks.value.length)} کارت ساخته می‌شود` : ''}
      </p>
      <div className={styles.actions}>
        <Button type="submit" variant="primary">
          {submitLabel}
        </Button>
        {onCancel && <Button onClick={onCancel}>انصراف</Button>}
      </div>
    </form>
  );
}
