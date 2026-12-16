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

export function setSettings(data: AppData, settings: Settings): AppData {
  return { ...data, settings };
}
