import { BackToDeckLink } from '../components/BackToDeckLink';
import { PageHeader } from '../components/PageHeader';
import { RequireDeck } from './RequireDeck';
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
        title={
          <>
            مطالعه: <bdi>{deck.name}</bdi>
          </>
        }
        actions={<BackToDeckLink deckId={deck.id} />}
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
