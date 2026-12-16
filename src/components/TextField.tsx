import { useId } from 'react';
import styles from './TextField.module.css';

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  multiline?: boolean;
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
  type = 'text',
  autoFocus,
}: Props) {
  const id = useId();
  const errorId = `${id}-error`;
  const fieldProps = {
    id,
    value,
    autoFocus,
    className: styles.input,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
  };

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {multiline ? (
        <textarea {...fieldProps} rows={2} onChange={(e) => onChange(e.target.value)} />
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
