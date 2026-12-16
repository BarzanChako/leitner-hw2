import { formatNumber, formatPercent } from '../../logic/format';
import type { QuizResult } from '../../logic/quiz';
import { Button, ButtonLink } from '../Button';
import { Panel } from '../Panel';
import { StatGrid } from '../StatGrid';
import studyStyles from '../study/Study.module.css';
import styles from './Quiz.module.css';
import { QuizAnswerDetails } from './QuizAnswerDetails';

interface Props {
  deckId: string;
  result: QuizResult;
  onRestart: () => void;
}

export function QuizResultView({ deckId, result, onRestart }: Props) {
  return (
    <Panel as="section" className={studyStyles.stack}>
      <h2>آزمون تمام شد</h2>
      <StatGrid
        items={[
          { label: 'درست', value: formatNumber(result.correct) },
          { label: 'غلط', value: formatNumber(result.wrong) },
          { label: 'درصد موفقیت', value: formatPercent(result.successPercent) },
        ]}
      />
      {result.mistakes.length > 0 && (
        <>
          <h3>اشتباه‌ها</h3>
          <ul className={styles.mistakes}>
            {result.mistakes.map((m) => (
              <li key={m.cardId} className={styles.mistake}>
                <QuizAnswerDetails question={m.question} userAnswer={m.userAnswer} correctAnswer={m.correctAnswer} />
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
