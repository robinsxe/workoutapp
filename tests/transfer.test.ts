import { describe, expect, test } from 'vitest';
import { createMemoryStore } from '../src/store/memory';
import { buildExport, exportDue, EXPORT_VERSION, parseImport } from '../src/store/transfer';
import { DEFAULT_SETTINGS, type SessionLog, type Settings } from '../src/store/types';

const DAY = 24 * 60 * 60 * 1000;

function makeLog(id: string, endedAt: number): SessionLog {
  return {
    id,
    sessionId: 's1',
    startedAt: endedAt - 1000,
    endedAt,
    finished: true,
    countsAsDone: true,
    manual: false,
    blocks: [{ blockIndex: 0, kind: 'amrap', feel: 'ok', movementIds: ['a'], rounds: 3 }] as SessionLog['blocks'],
  };
}

function file(overrides: Record<string, unknown>): string {
  return JSON.stringify({ app: 'workoutapp', version: 1, logs: [], settings: DEFAULT_SETTINGS, ...overrides });
}

test('export → parseImport ger tillbaka samma data', () => {
  const logs = [makeLog('a', 100), makeLog('b', 200)];
  const settings: Settings = { pointer: 2, levels: { squat: 1 }, lastExportAt: 50 };
  const exported = buildExport(logs, settings, 999);
  expect(exported.app).toBe('workoutapp');
  expect(exported.version).toBe(EXPORT_VERSION);
  expect(exported.exportedAt).toBe(999);
  const parsed = parseImport(JSON.stringify(exported));
  expect(parsed.ok).toBe(true);
  if (parsed.ok) {
    expect(parsed.file.logs).toEqual(logs);
    expect(parsed.file.settings).toEqual(settings);
    expect(parsed.file.exportedAt).toBe(999);
  }
});

describe('parseImport avvisar', () => {
  test.each([
    ['inte json', 'hej'],
    ['null', 'null'],
    ['en lista', '[]'],
    ['fel app', JSON.stringify({ app: 'annan', version: 1, logs: [], settings: DEFAULT_SETTINGS })],
    ['nyare version', JSON.stringify({ app: 'workoutapp', version: 2, logs: [], settings: DEFAULT_SETTINGS })],
    ['version som text', file({ version: '1' })],
    ['logs saknas', JSON.stringify({ app: 'workoutapp', version: 1, settings: DEFAULT_SETTINGS })],
    ['logg utan id', file({ logs: [{}] })],
    ['logg som null', file({ logs: [null] })],
    ['logg utan blocks', file({ logs: [{ ...makeLog('a', 1), blocks: undefined }] })],
    ['logg med icke-finit endedAt', file({ logs: [{ ...makeLog('a', 1), endedAt: 'x' }] })],
    ['logg med icke-boolesk finished', file({ logs: [{ ...makeLog('a', 1), finished: 1 }] })],
    ['settings saknas', JSON.stringify({ app: 'workoutapp', version: 1, logs: [] })],
    ['negativ pointer', file({ settings: { ...DEFAULT_SETTINGS, pointer: -1 } })],
    ['decimal pointer', file({ settings: { ...DEFAULT_SETTINGS, pointer: 1.5 } })],
    ['levels med negativt värde', file({ settings: { ...DEFAULT_SETTINGS, levels: { a: -1 } } })],
    ['levels som lista', file({ settings: { ...DEFAULT_SETTINGS, levels: [] } })],
    ['lastExportAt som text', file({ settings: { ...DEFAULT_SETTINGS, lastExportAt: 'igår' } })],
  ])('%s', (_name, text) => {
    const result = parseImport(text);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.length).toBeGreaterThan(0);
  });

  test('nyare version ger meddelandet om nyare version', () => {
    const result = parseImport(file({ version: 2 }));
    expect(result).toEqual({ ok: false, error: 'Filen kommer från en nyare version av appen' });
  });

  test('fel app ger meddelandet om att filen inte är en export', () => {
    const result = parseImport(file({ app: 'annan' }));
    expect(result).toEqual({ ok: false, error: 'Filen är inte en export från träningsappen' });
  });
});

test('avvisad import lämnar lagret orört', async () => {
  const store = createMemoryStore();
  await store.putLog(makeLog('a', 100));
  await store.setSettings({ pointer: 4, levels: { x: 1 }, lastExportAt: 7 });
  const logsBefore = await store.getLogs();
  const settingsBefore = await store.getSettings();

  const parsed = parseImport(file({ logs: [{}] }));
  expect(parsed.ok).toBe(false);
  if (parsed.ok) await store.replaceAll(parsed.file.logs, parsed.file.settings);

  expect(await store.getLogs()).toEqual(logsBefore);
  expect(await store.getSettings()).toEqual(settingsBefore);
});

test('godkänd import ersätter lagret via replaceAll', async () => {
  const store = createMemoryStore();
  await store.putLog(makeLog('old', 1));
  const settings: Settings = { pointer: 1, levels: {}, lastExportAt: null };
  const parsed = parseImport(JSON.stringify(buildExport([makeLog('new', 2)], settings, 10)));
  expect(parsed.ok).toBe(true);
  if (parsed.ok) await store.replaceAll(parsed.file.logs, parsed.file.settings);
  expect((await store.getLogs()).map((l) => l.id)).toEqual(['new']);
});

describe('exportDue', () => {
  const now = 100 * DAY;
  const at = (lastExportAt: number | null): Settings => ({ ...DEFAULT_SETTINGS, lastExportAt });

  test('aldrig exporterat → true', () => expect(exportDue(at(null), now)).toBe(true));
  test('6 dygn → false', () => expect(exportDue(at(now - 6 * DAY), now)).toBe(false));
  test('exakt 7 dygn → false', () => expect(exportDue(at(now - 7 * DAY), now)).toBe(false));
  test('7 dygn och 1 ms → true', () => expect(exportDue(at(now - 7 * DAY - 1), now)).toBe(true));
  test('8 dygn → true', () => expect(exportDue(at(now - 8 * DAY), now)).toBe(true));
});
