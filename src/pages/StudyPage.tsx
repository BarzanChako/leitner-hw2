import { ButtonLink } from '../components/Button';
import { PageHeader } from '../components/PageHeader';
import { RequireDeck } from '../components/RequireDeck';
import { StudyResult } from '../components/study/StudyResult';
import { StudySessionView } from '../components/study/StudySessionView';
import { StudyStart } from '../components/study/StudyStart';
import { useAppData } from '../state/useAppData';
import type { Deck } from '../types';

export function StudyPage() {
  return <RequireDeck>{(deck) => <StudyView deck={deck} />}</RequireDeck>;
}

/** Picks the screen from the saved session alone: running here, ended here, or start. */
function StudyView({ deck }: { deck: Deck }) {
  const { data } = useAppData();
  const session = data.session?.deckId === deck.id ? data.session : null;

  return (
    <>
      <PageHeader
        title={`مطالعه: ${deck.name}`}
        actions={<ButtonLink to={`/decks/${deck.id}`} size="small">بازگشت به مجموعه</ButtonLink>}
      />
      {session === null ? (
        <StudyStart deck={deck} />
      ) : session.endedAt === null ? (
        <StudySessionView session={session} />
      ) : (
        <StudyResult session={session} />
      )}
    </>
  );
}
