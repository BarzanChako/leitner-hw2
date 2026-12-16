import { describe, expect, it } from 'vitest';
import { makeCard, makeData, makeDeck, makeSession } from '../test/fixtures';
import { exportFileName, serializeExport, toExportData } from './appData';
import { parseImportFile } from './validate';

describe('exportFileName', () => {
  it('uses the zero-padded local date', () => {
    expect(exportFileName(new Date(2026, 0, 5, 23, 30).getTime())).toBe('leitner-export-2026-01-05.json');
    expect(exportFileName(new Date(2026, 11, 16).getTime())).toBe('leitner-export-2026-12-16.json');
  });
});

describe('serializeExport', () => {
  it('produces a file that imports back to the same decks and cards (no settings, no session)', () => {
    const data = makeData({
      decks: [makeDeck()],
      cards: [makeCard()],
      settings: { intervalUnit: 'minute' },
      session: makeSession({ queue: ['c1'] }),
    });
    const text = serializeExport(data);
    expect(JSON.parse(text)).not.toHaveProperty('settings');
    expect(JSON.parse(text)).not.toHaveProperty('session');
    expect(parseImportFile(text)).toEqual({ ok: true, value: toExportData(data) });
  });
});
