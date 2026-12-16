import styles from './StatGrid.module.css';

interface Props {
  items: readonly { label: string; value: string }[];
}

/** Result numbers as a grid of label/value pairs. */
export function StatGrid({ items }: Props) {
  return (
    <dl className={styles.stats}>
      {items.map((item) => (
        <div key={item.label} className={styles.stat}>
          <dt className={styles.statLabel}>{item.label}</dt>
          <dd className={styles.statValue}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
