import { ButtonLink } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { RequireDeck } from '../components/RequireDeck';

/** Placeholder until the written quiz step. */
export function QuizPage() {
  return (
    <RequireDeck>
      {(deck) => (
        <>
          <PageHeader title={`آزمون نوشتاری: ${deck.name}`} />
          <EmptyState title="آزمون نوشتاری به‌زودی اضافه می‌شود">
            <ButtonLink to={`/decks/${deck.id}`}>بازگشت به مجموعه</ButtonLink>
          </EmptyState>
        </>
      )}
    </RequireDeck>
  );
}
