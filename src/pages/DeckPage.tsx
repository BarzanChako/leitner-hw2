import { useMemo, useState } from 'react';
import { Button, ButtonLink } from '../components/Button';
import { CardForm } from '../components/CardForm';
import { CardSummary } from '../components/CardSummary';
import { ClozeForm } from '../components/ClozeForm';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { Panel } from '../components/Panel';
import { RequireDeck } from './RequireDeck';
import { SegmentedControl } from '../components/SegmentedControl';
import { getCardQuestion, getCardsDeletedWith } from '../logic/cards';
import { formatNumber } from '../logic/format';
import { getDeckCards, getDeckCounts, NO_CARDS } from '../logic/decks';
import { getUnfinishedSession } from '../logic/session';
import { useAppData } from '../state/useAppData';
import { useNow } from '../state/useNow';
import type { Deck, Flashcard } from '../types';
import styles from '../components/List.module.css';

type NewCardKind = Flashcard['kind'];

const KIND_OPTIONS: readonly { value: NewCardKind; label: string }[] = [
  { value: 'basic', label: 'کارت عادی' },
  { value: 'cloze', label: 'کارت جای خالی' },
];

export function DeckPage() {
  return <RequireDeck>{(deck) => <DeckView deck={deck} />}</RequireDeck>;
}

function DeckView({ deck }: { deck: Deck }) {
  const { data, addCard, editCard, deleteCard, addClozeNote, editClozeNote } = useAppData();
  const now = useNow();
  const cards = useMemo(() => getDeckCards(data.cards, deck.id), [data.cards, deck.id]);
  const { due: dueCount } = getDeckCounts(cards, now).get(deck.id) ?? NO_CARDS;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const deleting = cards.find((c) => c.id === deletingId) ?? null;
  const deleteCount = deleting === null ? 0 : getCardsDeletedWith(data.cards, deleting).length;
  const [newKind, setNewKind] = useState<NewCardKind>('basic');
  const sessionOpenHere = getUnfinishedSession(data)?.deckId === deck.id;

  return (
    <>
      <PageHeader
        title={<bdi>{deck.name}</bdi>}
        subtitle={`${formatNumber(cards.length)} کارت · ${formatNumber(dueCount)} سررسیده`}
        actions={
          <>
            <ButtonLink to={`/decks/${deck.id}/study`} variant="primary">
              {sessionOpenHere ? 'ادامه مطالعه' : 'شروع مطالعه'}
            </ButtonLink>
            <ButtonLink to={`/decks/${deck.id}/quiz`}>آزمون نوشتاری</ButtonLink>
          </>
        }
      />

      <Panel as="section">
        <h2 className={styles.sectionTitle}>کارت جدید</h2>
        <div className={styles.formStack}>
          <SegmentedControl legend="نوع کارت" options={KIND_OPTIONS} value={newKind} onChange={setNewKind} />
          {newKind === 'basic' ? (
            <CardForm submitLabel="افزودن کارت" onSubmit={(input) => addCard(deck.id, input)} />
          ) : (
            <ClozeForm submitLabel="ساخت کارت‌ها" onSubmit={(text) => addClozeNote(deck.id, text)} />
          )}
        </div>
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
              ) : editingId === card.id && card.kind === 'cloze' ? (
                <ClozeForm
                  submitLabel="ذخیره متن"
                  initialText={card.text}
                  autoFocus
                  onSubmit={(text) => {
                    const result = editClozeNote(card.noteId, text);
                    if (result.ok) setEditingId(null);
                    return result;
                  }}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <div className={styles.item}>
                  <CardSummary card={card} now={now} />
                  <div className={styles.actions}>
                    <Button size="small" onClick={() => setEditingId(card.id)}>
                      {card.kind === 'cloze' ? 'ویرایش متن' : 'ویرایش'}
                    </Button>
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
        {deleting && <p>کارت «<bdi>{getCardQuestion(deleting)}</bdi>» برای همیشه حذف می‌شود.</p>}
        {deleteCount > 1 && (
          <p>
            این کارت جای خالی است؛ متن آن و هر {formatNumber(deleteCount)} کارتِ ساخته‌شده از آن با هم حذف
            می‌شوند.
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
