import type { ElementType, ReactNode } from 'react';
import styles from './Panel.module.css';

interface Props {
  children: ReactNode;
  /** Rendered element, e.g. 'section' or 'li'. Default 'div'. */
  as?: ElementType;
  className?: string;
}

/** A surface box used for forms and list items. */
export function Panel({ children, as: Tag = 'div', className }: Props) {
  return <Tag className={className ? `${styles.panel} ${className}` : styles.panel}>{children}</Tag>;
}
