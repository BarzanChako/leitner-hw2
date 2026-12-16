import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { NameForm } from '../components/NameForm';
import { PageHeader } from '../components/PageHeader';
import { Panel } from '../components/Panel';
import { getDeckCounts, NO_CARDS } from '../logic/decks';
import { formatNumber } from '../logic/format';
import { getUnfinishedSession } from '../logic/session';
import { useAppData } from '../state/useAppData';
import { useNow } from '../state/useNow';
import styles from '../components/List.module.css';

export function DecksPage() {
  const { data, addDeck, renameDeck, deleteDeck } = useAppData();
  const now = useNow();
  const counts = useMemo(() => getDeckCounts(data.cards, now), [data.cards, now]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const deleting = data.decks.find((d) => d.id === deletingId) ?? null;

  return (
    <>
      <PageHeader title="مجموعه‌ها" />

      <Panel as="section">
        <NameForm label="نام مجموعه جدید" submitLabel="ساخت مجموعه" onSubmit={addDeck} />
      </Panel>

      {data.decks.length === 0 ? (
        <EmptyState title="هنوز مجموعه‌ای نساخته‌اید">
          <p>با فرم بالا اولین مجموعه را بسازید.</p>
        </EmptyState>
      ) : (
        <ul className={styles.list}>
          {data.decks.map((deck) => {
            const { total, due } = counts.get(deck.id) ?? NO_CARDS;
            return (
              <Panel as="li" key={deck.id}>
                {editingId === deck.id ? (
                  <NameForm
                    label="نام جدید"
                    submitLabel="ذخیره"
                    initialValue={deck.name}
                    autoFocus
                    onSubmit={(name) => {
                      const result = renameDeck(deck.id, name);
                      if (result.ok) setEditingId(null);
                      return result;
                    }}
                    onCancel={() => setEditingId(null)}
                  />
                ) : (
                  <div className={styles.item}>
                    <div className={styles.content}>
                      <Link to={`/decks/${deck.id}`} className={styles.title}>
                        <bdi>{deck.name}</bdi>
                      </Link>
                      <p className={styles.meta}>
                        <span>{formatNumber(total)} کارت</span>
                        {due > 0 ? (
                          <Badge tone="primary">{formatNumber(due)} سررسیده</Badge>
                        ) : (
                          <span>بدون کارت سررسیده</span>
                        )}
                      </p>
                    </div>
                    <div className={styles.actions}>
                      <Button size="small" onClick={() => setEditingId(deck.id)}>
                        تغییر نام
                      </Button>
                      <Button size="small" variant="danger" onClick={() => setDeletingId(deck.id)}>
                        حذف
                      </Button>
                    </div>
                  </div>
                )}
              </Panel>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title="حذف مجموعه"
        confirmLabel="حذف مجموعه"
        onConfirm={() => {
          if (deleting) deleteDeck(deleting.id);
          setDeletingId(null);
        }}
        onCancel={() => setDeletingId(null)}
      >
        {deleting && (
          <>
            <p>
              مجموعه «<bdi>{deleting.name}</bdi>» و{' '}
              {formatNumber((counts.get(deleting.id) ?? NO_CARDS).total)} کارت آن برای همیشه حذف
              می‌شود.
            </p>
            {getUnfinishedSession(data)?.deckId === deleting.id && (
              <p>جلسه مطالعه نیمه‌تمام این مجموعه هم حذف می‌شود.</p>
            )}
          </>
        )}
      </ConfirmDialog>
    </>
  );
}
