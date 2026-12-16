import text from '../styles/text.module.css';
import styles from './Switch.module.css';

interface Props {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** Native checkbox styled as a switch; keeps keyboard and screen-reader support. */
export function Switch({ label, hint, checked, onChange }: Props) {
  return (
    <label className={styles.switchRow}>
      <input
        type="checkbox"
        role="switch"
        className={styles.switch}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className={styles.text}>
        <span className={styles.label}>{label}</span>
        {hint && <span className={text.hint}>{hint}</span>}
      </span>
    </label>
  );
}
