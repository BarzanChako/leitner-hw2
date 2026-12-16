import { ButtonLink } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { RequireDeck } from '../components/RequireDeck';

/** Placeholder until the study session step. */
export function StudyPage() {
  return (
    <RequireDeck>
      {(deck) => (
        <>
          <PageHeader title={`مطالعه: ${deck.name}`} />
          <EmptyState title="جلسه مطالعه به‌زودی اضافه می‌شود">
            <ButtonLink to={`/decks/${deck.id}`}>بازگشت به مجموعه</ButtonLink>
          </EmptyState>
        </>
      )}
    </RequireDeck>
  );
}
