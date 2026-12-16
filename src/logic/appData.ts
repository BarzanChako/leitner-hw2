import { SCHEMA_VERSION } from '../types';
import type { AppData, ExportData, Settings } from '../types';

export const DEFAULT_SETTINGS: Settings = { intervalUnit: 'day' };

export function emptyAppData(): AppData {
  return {
    version: SCHEMA_VERSION,
    decks: [],
    cards: [],
    settings: DEFAULT_SETTINGS,
    session: null,
  };
}

/** The part of the app data that goes into an exported file. */
export function toExportData(data: AppData): ExportData {
  return { version: SCHEMA_VERSION, decks: data.decks, cards: data.cards };
}

/** Replaces decks and cards with an imported file; keeps settings and clears the session. */
export function replaceWithImport(data: AppData, imported: ExportData): AppData {
  return { ...data, decks: imported.decks, cards: imported.cards, session: null };
}

/** Removes cards and drops them from the remaining queue of the open session. */
export function removeCards(data: AppData, cardIds: ReadonlySet<string>): AppData {
  const session = data.session && {
    ...data.session,
    queue: data.session.queue.filter((id) => !cardIds.has(id)),
  };
  return { ...data, cards: data.cards.filter((c) => !cardIds.has(c.id)), session };
}

export function setSettings(data: AppData, settings: Settings): AppData {
  return { ...data, settings };
}

/** The export file's content: decks and cards with the schema version. */
export function serializeExport(data: AppData): string {
  return JSON.stringify(toExportData(data), null, 2);
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** File name like leitner-export-2026-01-05.json (local date). */
export function exportFileName(now: number): string {
  const date = new Date(now);
  return `leitner-export-${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}.json`;
}
