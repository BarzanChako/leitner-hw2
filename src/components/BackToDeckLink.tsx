import { ButtonLink } from './Button';

/** The single «بازگشت به مجموعه» link, shown in the study and quiz page headers. */
export function BackToDeckLink({ deckId }: { deckId: string }) {
  return (
    <ButtonLink to={`/decks/${deckId}`} size="small">
      بازگشت به مجموعه
    </ButtonLink>
  );
}
