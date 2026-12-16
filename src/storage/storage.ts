import type { AppData, LoadResult, Result } from '../types';
import { emptyAppData } from '../logic/appData';
import { messages } from '../logic/messages';
import { err, ok } from '../logic/result';
import { parseStoredData } from '../logic/validate';

export const STORAGE_KEY = 'leitner-hw2:data';

/** Reads and validates the stored data. Never throws. */
export function loadData(): LoadResult {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return { data: emptyAppData(), warnings: [], error: messages.storageUnavailable };
  }
  return parseStoredData(raw);
}

/** Writes all data under one key. Never throws (quota or disabled storage → error result). */
export function saveData(data: AppData): Result<null> {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return ok(null);
  } catch {
    return err(messages.storageSaveFailed);
  }
}
