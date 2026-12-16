import { getClozeSegments } from '../logic/cloze';
import styles from './ClozeText.module.css';

interface Props {
  text: string;
  /** The blank to highlight; the other blanks are shown as plain text. */
  target: string;
}

/** Full cloze sentence without brackets, with the target blank highlighted. */
export function ClozeText({ text, target }: Props) {
  return (
    <>
      {getClozeSegments(text, target).map((segment, index) =>
        segment.kind === 'target' ? (
          <mark key={index} className={styles.target}>
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  );
}
