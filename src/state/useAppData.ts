import { useContext } from 'react';
import { AppDataContext } from './appDataContext';
import type { AppDataContextValue } from './appDataContext';

export function useAppData(): AppDataContextValue {
  const value = useContext(AppDataContext);
  if (value === null) throw new Error('useAppData must be used inside <AppDataProvider>');
  return value;
}
