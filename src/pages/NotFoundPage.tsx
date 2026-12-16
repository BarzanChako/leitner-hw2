import { ButtonLink } from '../components/Button';
import { EmptyState } from '../components/EmptyState';

export function NotFoundPage() {
  return (
    <EmptyState title="پیدا نشد">
      <p>صفحه یا مجموعه‌ای که دنبالش هستید وجود ندارد.</p>
      <ButtonLink to="/" variant="primary">
        بازگشت به مجموعه‌ها
      </ButtonLink>
    </EmptyState>
  );
}
