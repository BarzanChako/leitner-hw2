import { formatNumber } from '../../logic/format';
import { Button } from '../Button';
import { EmptyState } from '../EmptyState';
import { Panel } from '../Panel';
import studyStyles from '../study/Study.module.css';
import styles from './Quiz.module.css';

interface Props {
  cardCount: number;
  onStart: () => void;
}

export function QuizStart({ cardCount, onStart }: Props) {
  if (cardCount === 0) {
    return (
      <EmptyState title="این مجموعه هنوز کارتی ندارد" />
    );
  }
  return (
    <Panel as="section" className={studyStyles.stack}>
      <p>{formatNumber(cardCount)} کارت در این آزمون است.</p>
      <p className={styles.muted}>آزمون جعبه و زمان مرور هیچ کارتی را تغییر نمی‌دهد.</p>
      <div className={studyStyles.actions}>
        <Button variant="primary" onClick={onStart}>
          شروع آزمون
        </Button>
      </div>
    </Panel>
  );
}
