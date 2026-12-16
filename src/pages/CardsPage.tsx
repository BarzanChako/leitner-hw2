import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { Button, ButtonLink } from '../components/Button';
import { CardSummary } from '../components/CardSummary';
import { EmptyState } from '../components/EmptyState';
import listStyles from '../components/List.module.css';
import { PageHeader } from '../components/PageHeader';
import { Panel } from '../components/Panel';
import { TextField } from '../components/TextField';
import { filterCards, parseStatusFilter, toFilterParams } from '../logic/filters';
import type { CardStatusFilter } from '../logic/filters';
import { formatNumber } from '../logic/format';
import { useAppData } from '../state/useAppData';
import { useNow } from '../state/useNow';
import styles from './CardsPage.module.css';

const STATUS_OPTIONS: readonly { value: CardStatusFilter; label: string }[] = [
  { value: 'all', label: 'همه' },
  { value: 'due', label: 'سررسیده' },
  { value: 'notDue', label: 'سررسیدنشده' },
];

/** All cards with search and status filter. Query and status live only in the URL. */
export function CardsPage() {
  const { data } = useAppData();
  const now = useNow();
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const status = parseStatusFilter(params.get('status'));

  // Computed from the source data on every render; never stored.
  const results = useMemo(() => filterCards(data.cards, query, status, now), [data.cards, query, status, now]);
  const decksById = useMemo(() => new Map(data.decks.map((d) => [d.id, d])), [data.decks]);

  // replace: typing doesn't add a history entry per keystroke.
  const setFilters = (nextQuery: string, nextStatus: CardStatusFilter) =>
    setParams(toFilterParams(nextQuery, nextStatus), { replace: true });

  const total = data.cards.length;

  return (
    <>
      <PageHeader title="همه کارت‌ها" />

      {total === 0 ? (
        <EmptyState title="هنوز کارتی ندارید">
          <p>اول یک مجموعه بسازید و به آن کارت اضافه کنید.</p>
          <ButtonLink to="/" variant="primary">
            رفتن به مجموعه‌ها
          </ButtonLink>
        </EmptyState>
      ) : (
        <>
          <Panel as="section" className={styles.controls}>
            <TextField
              type="search"
              label="جست‌وجو در سوال و پاسخ"
              value={query}
              onChange={(value) => setFilters(value, status)}
            />
            <fieldset className={styles.statusGroup}>
              <legend>وضعیت</legend>
              {STATUS_OPTIONS.map((option) => (
                <label key={option.value} className={styles.option}>
                  <input
                    type="radio"
                    name="status"
                    value={option.value}
                    checked={status === option.value}
                    onChange={() => setFilters(query, option.value)}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </fieldset>
          </Panel>

          <p className={styles.count} aria-live="polite">
            {results.length === total
              ? `${formatNumber(total)} کارت`
              : `${formatNumber(results.length)} از ${formatNumber(total)} کارت`}
          </p>

          {results.length === 0 ? (
            <EmptyState title="نتیجه‌ای پیدا نشد">
              <p>عبارت جست‌وجو یا فیلتر وضعیت را تغییر دهید.</p>
              <Button variant="primary" onClick={() => setFilters('', 'all')}>
                پاک کردن فیلترها
              </Button>
            </EmptyState>
          ) : (
            <ul className={listStyles.list}>
              {results.map((card) => (
                <Panel as="li" key={card.id}>
                  <CardSummary card={card} now={now} deck={decksById.get(card.deckId)} />
                </Panel>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
