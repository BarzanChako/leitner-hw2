import { useEffect, useRef, useState } from 'react';
import { getCardAnswer, getCardQuestion } from '../../logic/cards';
import type { AnswerOutcome, Flashcard } from '../../types';
import { Button } from '../Button';
import { ClozeText } from '../ClozeText';
import { CardTimer } from './CardTimer';
import styles from './Study.module.css';

interface Props {
  card: Flashcard;
  /** Timed mode: a 15 s countdown records 'timeout' when it runs out. */
  timed: boolean;
  onAnswer: (outcome: AnswerOutcome) => void;
}

/**
 * One card: question → show answer → knew it / didn't.
 * The parent remounts it (via `key`) for every new card, which resets the answer, the lock and
 * the timer; after a reload the current card therefore starts again at its question (and 15 s).
 */
export function StudyCard({ card, timed, onAnswer }: Props) {
  const [revealed, setRevealed] = useState(false);
  const [locked, setLocked] = useState(false);
  // Synchronous guard shared by the answer buttons and the timeout: the first one wins.
  const lockedRef = useRef(false);
  const answerRef = useRef<HTMLDivElement>(null);

  // Move focus to the answer when it appears, so keyboard and screen-reader users land on it.
  useEffect(() => {
    if (revealed) answerRef.current?.focus();
  }, [revealed]);

  const answer = (outcome: AnswerOutcome) => {
    if (lockedRef.current) return;
    lockedRef.current = true;
    setLocked(true);
    onAnswer(outcome);
  };

  return (
    <article className={styles.card}>
      {timed && <CardTimer onExpire={() => answer('timeout')} />}

      <div className={styles.face}>
        <p className={styles.faceLabel}>سوال</p>
        <p className={styles.question} dir="auto">
          {getCardQuestion(card)}
        </p>
      </div>

      {revealed ? (
        <>
          <div ref={answerRef} className={`${styles.face} ${styles.answerFace}`} tabIndex={-1}>
            <p className={styles.faceLabel}>پاسخ</p>
            {card.kind === 'cloze' ? (
              <p className={styles.answer} dir="auto">
                <ClozeText text={card.text} target={card.clozeAnswer} />
              </p>
            ) : (
              <p className={styles.answer} dir="auto">
                {getCardAnswer(card)}
              </p>
            )}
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
          <Button variant="primary" disabled={locked} onClick={() => setRevealed(true)} autoFocus>
            نمایش پاسخ
          </Button>
        </div>
      )}
    </article>
  );
}
