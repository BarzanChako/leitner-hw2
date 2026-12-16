import { useCallback, useState } from 'react';
import type { Result } from '../types';

/** Error message of the last action: `show(result)` keeps it on failure and clears it on success. */
export function useActionError() {
  const [error, setError] = useState<string | null>(null);
  const show = useCallback((result: Result<unknown>) => setError(result.ok ? null : result.error), []);
  const clear = useCallback(() => setError(null), []);
  return { error, show, clear };
}
