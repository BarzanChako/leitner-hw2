import styles from './Quiz.module.css';

interface Props {
  /** Shown first when given (result list); the question screen already shows it. */
  question?: string;
  userAnswer: string;
  correctAnswer: string;
}

/** «سوال / پاسخ شما / پاسخ درست» rows; an empty user answer is shown as «(خالی)». */
export function QuizAnswerDetails({ question, userAnswer, correctAnswer }: Props) {
  return (
    <>
      {question !== undefined && (
        <p>
          <span className={styles.muted}>سوال: </span>
          <bdi>{question}</bdi>
        </p>
      )}
      <p>
        <span className={styles.muted}>پاسخ شما: </span>
        {userAnswer.trim() === '' ? '(خالی)' : <bdi>{userAnswer}</bdi>}
      </p>
      <p>
        <span className={styles.muted}>پاسخ درست: </span>
        <bdi>{correctAnswer}</bdi>
      </p>
    </>
  );
}
