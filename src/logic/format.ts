const numberFormat = new Intl.NumberFormat('fa-IR');
const dateTimeFormat = new Intl.DateTimeFormat('fa-IR', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

/** Number with Persian digits. */
export function formatNumber(n: number): string {
  return numberFormat.format(n);
}

/** Date and time (hour:minute) in the Persian calendar with Persian digits. */
export function formatDateTime(ms: number): string {
  return dateTimeFormat.format(ms);
}

/** Duration like «۲ دقیقه و ۵ ثانیه», or «۴۰ ثانیه» under a minute. */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) return `${formatNumber(seconds)} ثانیه`;
  if (seconds === 0) return `${formatNumber(minutes)} دقیقه`;
  return `${formatNumber(minutes)} دقیقه و ${formatNumber(seconds)} ثانیه`;
}

/** Percentage like «۸۵٪», or «—» when there is no value (nothing answered). */
export function formatPercent(value: number | null): string {
  return value === null ? '—' : `${formatNumber(value)}٪`;
}
