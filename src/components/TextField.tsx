import { useId } from 'react';
import text from '../styles/text.module.css';
import styles from './TextField.module.css';

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  multiline?: boolean;
  /** Textarea height in lines. */
  rows?: number;
  /** Help text under the label. */
  hint?: string;
  /** Input type for single-line fields. */
  type?: 'text' | 'search';
  autoFocus?: boolean;
}

/** Labelled input or textarea with an inline error message. */
export function TextField({
  label,
  value,
  onChange,
  error,
  multiline = false,
  rows = 2,
  hint,
  type = 'text',
  autoFocus,
}: Props) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [hint ? hintId : '', error ? errorId : ''].filter(Boolean).join(' ');
  const fieldProps = {
    id,
    value,
    autoFocus,
    className: styles.input,
    dir: 'auto',
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy || undefined,
  };

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {hint && (
        <p id={hintId} className={text.hint}>
          {hint}
        </p>
      )}
      {multiline ? (
        <textarea {...fieldProps} rows={rows} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input {...fieldProps} type={type} onChange={(e) => onChange(e.target.value)} />
      )}
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
