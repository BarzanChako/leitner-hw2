import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Result } from '../types';
import { Button } from './Button';
import styles from './Form.module.css';
import { TextField } from './TextField';

interface Props {
  label: string;
  submitLabel: string;
  initialValue?: string;
  /** Returns an error result to show under the field; on success the field resets. */
  onSubmit: (value: string) => Result<unknown>;
  onCancel?: () => void;
  autoFocus?: boolean;
}

/** One text field with submit (and optional cancel); used to create and rename decks. */
export function NameForm({ label, submitLabel, initialValue = '', onSubmit, onCancel, autoFocus }: Props) {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const result = onSubmit(value);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    setValue(initialValue);
  };

  return (
    <form className={styles.inline} onSubmit={handleSubmit} noValidate>
      <TextField
        label={label}
        value={value}
        onChange={(v) => {
          setValue(v);
          setError(null);
        }}
        error={error}
        autoFocus={autoFocus}
      />
      <div className={styles.actions}>
        <Button type="submit" variant="primary">
          {submitLabel}
        </Button>
        {onCancel && <Button onClick={onCancel}>انصراف</Button>}
      </div>
    </form>
  );
}
