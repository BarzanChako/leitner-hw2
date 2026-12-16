import { formatNumber } from '../../logic/format';
import type { QuizResult } from '../../logic/quiz';
import { Button, ButtonLink } from '../Button';
import { Panel } from '../Panel';
import { StatGrid } from '../StatGrid';
import studyStyles from '../study/Study.module.css';
import styles from './Quiz.module.css';

interface Props {
  deckId: string;
  result: QuizResult;
  onRestart: () => void;
}

export function QuizResultView({ deckId, result, onRestart }: Props) {
  const percent = result.answered === 0 ? null : Math.round((result.correct / result.answered) * 100);
  return (
    <Panel as="section" className={studyStyles.stack}>
      <h2>آزمون تمام شد</h2>
      <StatGrid
        items={[
          { label: 'درست', value: formatNumber(result.correct) },
          { label: 'غلط', value: formatNumber(result.wrong) },
          { label: 'درصد موفقیت', value: percent === null ? '—' : `${formatNumber(percent)}٪` },
        ]}
      />
      {result.mistakes.length > 0 && (
        <>
          <h3>اشتباه‌ها</h3>
          <ul className={styles.mistakes}>
            {result.mistakes.map((m) => (
              <li key={m.cardId} className={styles.mistake}>
                <p>
                  <span className={styles.muted}>سوال: </span>
                  {m.question}
                </p>
                <p>
                  <span className={styles.muted}>پاسخ شما: </span>
                  {m.userAnswer.trim() === '' ? '(خالی)' : m.userAnswer}
                </p>
                <p>
                  <span className={styles.muted}>پاسخ درست: </span>
                  {m.correctAnswer}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className={studyStyles.actions}>
        <ButtonLink to={`/decks/${deckId}`}>بازگشت به مجموعه</ButtonLink>
        <Button variant="primary" onClick={onRestart}>
          آزمون دوباره
        </Button>
      </div>
    </Panel>
  );
}
