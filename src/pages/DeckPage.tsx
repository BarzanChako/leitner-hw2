import { useMemo, useState } from 'react';
import { Button, ButtonLink } from '../components/Button';
import { CardForm } from '../components/CardForm';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { Panel } from '../components/Panel';
import { RequireDeck } from '../components/RequireDeck';
import { formatDateTime, formatNumber } from '../logic/format';
import { isDue } from '../logic/leitner';
import { useAppData } from '../state/useAppData';
import { useNow } from '../state/useNow';
import type { Deck, Flashcard } from '../types';
import styles from './List.module.css';

export function DeckPage() {
  return <RequireDeck>{(deck) => <DeckView deck={deck} />}</RequireDeck>;
}

function DeckView({ deck }: { deck: Deck }) {
  const { data, addCard, editCard, deleteCard } = useAppData();
  const now = useNow();
  const cards = useMemo(() => data.cards.filter((c) => c.deckId === deck.id), [data.cards, deck.id]);
  const dueCount = cards.filter((c) => isDue(c, now)).length;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const deleting = cards.find((c) => c.id === deletingId) ?? null;

  return (
    <>
      <PageHeader
        title={deck.name}
        subtitle={`${formatNumber(cards.length)} کارت · ${formatNumber(dueCount)} سررسیده`}
        actions={
          <>
            <ButtonLink to={`/decks/${deck.id}/study`} variant="primary">
              شروع مطالعه
            </ButtonLink>
            <ButtonLink to={`/decks/${deck.id}/quiz`}>آزمون نوشتاری</ButtonLink>
          </>
        }
      />

      <Panel as="section">
        <h2 className={styles.sectionTitle}>کارت جدید</h2>
        <CardForm submitLabel="افزودن کارت" onSubmit={(input) => addCard(deck.id, input)} />
      </Panel>

      {cards.length === 0 ? (
        <EmptyState title="این مجموعه هنوز کارتی ندارد">
          <p>با فرم بالا اولین کارت را اضافه کنید.</p>
        </EmptyState>
      ) : (
        <ul className={styles.list}>
          {cards.map((card) => (
            <Panel as="li" key={card.id}>
              {editingId === card.id && card.kind === 'basic' ? (
                <CardForm
                  submitLabel="ذخیره"
                  initial={{ question: card.question, answer: card.answer }}
                  autoFocus
                  onSubmit={(input) => {
                    const result = editCard(card.id, input);
                    if (result.ok) setEditingId(null);
                    return result;
                  }}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <div className={styles.item}>
                  <CardSummary card={card} now={now} />
                  <div className={styles.actions}>
                    {card.kind === 'basic' && (
                      <Button size="small" onClick={() => setEditingId(card.id)}>
                        ویرایش
                      </Button>
                    )}
                    <Button size="small" variant="danger" onClick={() => setDeletingId(card.id)}>
                      حذف
                    </Button>
                  </div>
                </div>
              )}
            </Panel>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title="حذف کارت"
        confirmLabel="حذف کارت"
        onConfirm={() => {
          if (deleting) deleteCard(deleting.id);
          setDeletingId(null);
        }}
        onCancel={() => setDeletingId(null)}
      >
        {deleting && <p>کارت «{cardTexts(deleting).question}» برای همیشه حذف می‌شود.</p>}
      </ConfirmDialog>
    </>
  );
}

/** Text shown for a card. Cloze cards show their raw text until the cloze step derives the question. */
function cardTexts(card: Flashcard): { question: string; answer: string } {
  return card.kind === 'basic'
    ? { question: card.question, answer: card.answer }
    : { question: card.text, answer: card.clozeAnswer };
}

function CardSummary({ card, now }: { card: Flashcard; now: number }) {
  const { question, answer } = cardTexts(card);
  return (
    <div className={styles.content}>
      <p className={styles.title}>{question}</p>
      <p>{answer}</p>
      <p className={styles.meta}>
        <span>جعبه {formatNumber(card.box)}</span>
        {isDue(card, now) ? (
          <span className={styles.badge}>سررسیده</span>
        ) : (
          <span>مرور بعدی: {formatDateTime(card.nextReviewAt)}</span>
        )}
      </p>
    </div>
  );
}
