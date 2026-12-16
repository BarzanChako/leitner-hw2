import { useEffect, useRef, useState } from 'react';
import { getCardAnswer, getCardQuestion } from '../../logic/cards';
import type { AnswerOutcome, Flashcard } from '../../types';
import { Button } from '../Button';
import styles from './Study.module.css';

interface Props {
  card: Flashcard;
  onAnswer: (outcome: AnswerOutcome) => void;
}

/**
 * One card: question → show answer → knew it / didn't.
 * The parent remounts it (via `key`) for every new card, which resets `revealed` and `locked`;
 * after a reload the current card therefore starts again at its question.
 */
export function StudyCard({ card, onAnswer }: Props) {
  const [revealed, setRevealed] = useState(false);
  const [locked, setLocked] = useState(false);
  const answerRef = useRef<HTMLDivElement>(null);

  // Move focus to the answer when it appears, so keyboard and screen-reader users land on it.
  useEffect(() => {
    if (revealed) answerRef.current?.focus();
  }, [revealed]);

  const answer = (outcome: AnswerOutcome) => {
    if (locked) return;
    setLocked(true);
    onAnswer(outcome);
  };

  return (
    <article className={styles.card}>
      <div className={styles.face}>
        <p className={styles.faceLabel}>سوال</p>
        <p className={styles.question}>{getCardQuestion(card)}</p>
      </div>

      {revealed ? (
        <>
          <div ref={answerRef} className={`${styles.face} ${styles.answerFace}`} tabIndex={-1}>
            <p className={styles.faceLabel}>پاسخ</p>
            <p className={styles.answer}>{getCardAnswer(card)}</p>
          </div>
          <div className={styles.actions}>
            <Button variant="primary" disabled={locked} onClick={() => answer('correct')}>
              بلد بودم
            </Button>
            <Button variant="danger" disabled={locked} onClick={() => answer('wrong')}>
              بلد نبودم
            </Button>
          </div>
        </>
      ) : (
        <div className={styles.actions}>
          <Button variant="primary" onClick={() => setRevealed(true)} autoFocus>
            نمایش پاسخ
          </Button>
        </div>
      )}
    </article>
  );
}
