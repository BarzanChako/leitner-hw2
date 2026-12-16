import { useAppData } from './useAppData';

/** Current time for due checks; see AppDataContextValue.now for when it refreshes. */
export function useNow(): number {
  return useAppData().now;
}
