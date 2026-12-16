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
