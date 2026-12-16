import { useState } from 'react';
import type { FormEvent } from 'react';
import { checkBasicInput } from '../logic/cards';
import type { BasicCardFieldErrors, BasicCardInput } from '../logic/cards';
import type { Result } from '../types';
import { Button } from './Button';
import styles from './Form.module.css';
import { TextField } from './TextField';

const NO_ERRORS: BasicCardFieldErrors = { question: null, answer: null };
const EMPTY_INPUT: BasicCardInput = { question: '', answer: '' };

interface Props {
  submitLabel: string;
  initial?: BasicCardInput;
  /** Called only when both fields are filled; an error result is shown under the form. */
  onSubmit: (input: BasicCardInput) => Result<unknown>;
  onCancel?: () => void;
  autoFocus?: boolean;
}

/** Question + answer form; used to add and edit basic cards. */
export function CardForm({ submitLabel, initial = EMPTY_INPUT, onSubmit, onCancel, autoFocus }: Props) {
  const [input, setInput] = useState(initial);
  const [fieldErrors, setFieldErrors] = useState(NO_ERRORS);
  const [formError, setFormError] = useState<string | null>(null);

  const update = (field: keyof BasicCardInput, value: string) => {
    setInput((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: null }));
    setFormError(null);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const errors = checkBasicInput(input);
    setFieldErrors(errors);
    if (errors.question !== null || errors.answer !== null) return;

    const result = onSubmit(input);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setFormError(null);
    setInput(initial);
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <TextField
        label="سوال"
        value={input.question}
        onChange={(v) => update('question', v)}
        error={fieldErrors.question}
        multiline
        autoFocus={autoFocus}
      />
      <TextField
        label="پاسخ"
        value={input.answer}
        onChange={(v) => update('answer', v)}
        error={fieldErrors.answer}
        multiline
      />
      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}
      <div className={styles.actions}>
        <Button type="submit" variant="primary">
          {submitLabel}
        </Button>
        {onCancel && <Button onClick={onCancel}>انصراف</Button>}
      </div>
    </form>
  );
}
