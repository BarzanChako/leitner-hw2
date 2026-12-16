import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { getCardAnswer, getCardQuestion } from '../../logic/cards';
import type { QuizAnswer } from '../../logic/quiz';
import type { Flashcard } from '../../types';
import { Button } from '../Button';
import { TextField } from '../TextField';
import studyStyles from '../study/Study.module.css';
import styles from './Quiz.module.css';

interface Props {
  card: Flashcard;
  /** The recorded answer for this card; when set, feedback is shown. */
  answer: QuizAnswer | undefined;
  isLast: boolean;
  onSubmit: (userInput: string) => void;
  onNext: () => void;
}

/**
 * One quiz question. The parent remounts it per card (via `key`). A synchronous lock lets only one
 * submit through (double Enter). After submitting, focus moves to the feedback panel, not to the
 * next button, so a repeated Enter cannot skip the feedback.
 */
export function QuizQuestion({ card, answer, isLast, onSubmit, onNext }: Props) {
  const [input, setInput] = useState('');
  const lockedRef = useRef(false);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const submitted = answer !== undefined;

  useEffect(() => {
    if (submitted) feedbackRef.current?.focus();
  }, [submitted]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (lockedRef.current) return;
    lockedRef.current = true;
    onSubmit(input);
  };

  return (
    <article className={studyStyles.card}>
      <div className={studyStyles.face}>
        <p className={studyStyles.faceLabel}>سوال</p>
        <p className={studyStyles.question}>{getCardQuestion(card)}</p>
      </div>

      {answer === undefined ? (
        <form className={studyStyles.face} onSubmit={handleSubmit} noValidate>
          <TextField label="پاسخ شما" value={input} onChange={setInput} autoFocus />
          <div className={studyStyles.actions}>
            <Button type="submit" variant="primary">
              ثبت
            </Button>
          </div>
        </form>
      ) : (
        <>
          <div
            ref={feedbackRef}
            tabIndex={-1}
            className={`${styles.feedback} ${answer.correct ? styles.right : styles.wrongAnswer}`}
          >
            <p className={styles.verdict}>{answer.correct ? 'درست' : 'غلط'}</p>
            <p>
              <span className={styles.muted}>پاسخ شما: </span>
              {answer.userAnswer.trim() === '' ? '(خالی)' : answer.userAnswer}
            </p>
            <p>
              <span className={styles.muted}>پاسخ درست: </span>
              {getCardAnswer(card)}
            </p>
          </div>
          <div className={studyStyles.actions}>
            <Button variant="primary" onClick={onNext}>
              {isLast ? 'دیدن نتیجه' : 'سوال بعدی'}
            </Button>
          </div>
        </>
      )}
    </article>
  );
}
