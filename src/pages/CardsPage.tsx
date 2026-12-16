import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';

/** Placeholder until the search and filter step. */
export function CardsPage() {
  return (
    <>
      <PageHeader title="همه کارت‌ها" />
      <EmptyState title="جست‌وجو و فیلتر کارت‌ها به‌زودی اضافه می‌شود" />
    </>
  );
}
