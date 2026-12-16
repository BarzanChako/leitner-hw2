import { describe, expect, it } from 'vitest';
import { formatPercent } from './format';

describe('formatPercent', () => {
  it('shows Persian digits with ٪, or — when there is no value', () => {
    expect(formatPercent(85)).toBe('۸۵٪');
    expect(formatPercent(0)).toBe('۰٪');
    expect(formatPercent(null)).toBe('—');
  });
});
