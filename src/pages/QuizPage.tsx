import { useState } from 'react';
import { Alert } from '../components/Alert';
import { ButtonLink } from '../components/Button';
import { PageHeader } from '../components/PageHeader';
import { ProgressLine } from '../components/ProgressLine';
import { QuizQuestion } from '../components/quiz/QuizQuestion';
import { QuizResultView } from '../components/quiz/QuizResultView';
import { QuizStart } from '../components/quiz/QuizStart';
import { RequireDeck } from './RequireDeck';
import studyStyles from '../components/study/Study.module.css';
import { getDeckCards } from '../logic/decks';
import { getCurrentQuizCardId, getQuizResult, startQuiz, submitAnswer } from '../logic/quiz';
import type { QuizState } from '../logic/quiz';
import { useActionError } from '../state/useActionError';
import { useAppData } from '../state/useAppData';
import type { Deck } from '../types';

export function QuizPage() {
  return <RequireDeck>{(deck) => <QuizView key={deck.id} deck={deck} />}</RequireDeck>;
}

/**
 * The quiz lives only in this component's state: it is not saved and calls no data-changing action,
 * so boxes and review times never change.
 */
function QuizView({ deck }: { deck: Deck }) {
  const { data } = useAppData();
  const [quiz, setQuiz] = useState<QuizState | null>(null);
  const [showingFeedback, setShowingFeedback] = useState(false);
  const { error, show, clear } = useActionError();

  const start = () => {
    setQuiz(startQuiz(data.cards, deck.id));
    setShowingFeedback(false);
    clear();
  };

  const header = (
    <PageHeader
      title={`آزمون نوشتاری: ${deck.name}`}
      actions={<ButtonLink to={`/decks/${deck.id}`} size="small">بازگشت به مجموعه</ButtonLink>}
    />
  );

  if (quiz === null) {
    const cardCount = getDeckCards(data.cards, deck.id).length;
    return (
      <>
        {header}
        <QuizStart deck={deck} cardCount={cardCount} onStart={start} />
      </>
    );
  }

  const result = getQuizResult(quiz, data.cards);
  const currentId = getCurrentQuizCardId(quiz);
  const lastAnswer = quiz.answers.at(-1);
  // While feedback is shown, the displayed card is the one just answered.
  const displayedId = showingFeedback ? lastAnswer?.cardId : currentId;
  const card = data.cards.find((c) => c.id === displayedId);

  if (card === undefined) {
    return (
      <>
        {header}
        <QuizResultView deckId={deck.id} result={result} onRestart={start} />
      </>
    );
  }

  return (
    <>
      {header}
      <section className={studyStyles.stack} aria-label="آزمون نوشتاری">
        <ProgressLine
          label="سوال"
          position={showingFeedback ? quiz.answers.length : quiz.answers.length + 1}
          total={result.total}
          correct={result.correct}
          wrong={result.wrong}
        />
        {error && <Alert variant="error">{error}</Alert>}
        <QuizQuestion
          key={card.id}
          card={card}
          answer={showingFeedback ? lastAnswer : undefined}
          isLast={currentId === null}
          onSubmit={(input) => {
            const next = submitAnswer(quiz, data.cards, card.id, input);
            show(next);
            if (!next.ok) return;
            setQuiz(next.value);
            setShowingFeedback(true);
          }}
          onNext={() => setShowingFeedback(false)}
        />
      </section>
    </>
  );
}
