import { describe, expect, test } from 'vitest';
import { createMemoryStore } from '../src/store/memory';
import { buildExport, exportDue, EXPORT_VERSION, importedSettings, logsForExport, parseImport } from '../src/store/transfer';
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
  const settings: Settings = { pointer: 2, levels: { squat: 1 }, lastExportAt: 50, programId: 'p' };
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
    ['programId som tal', file({ settings: { ...DEFAULT_SETTINGS, programId: 3 } })],
    ['lastExportAt som text', file({ settings: { ...DEFAULT_SETTINGS, lastExportAt: 'igår' } })],
  ])('%s', (_name, text) => {
    const result = parseImport(text);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.length).toBeGreaterThan(0);
  });

  const goodBlock = {
    blockIndex: 1,
    kind: 'strength',
    feel: 'ok',
    movementIds: ['squat'],
    calibrate: false,
    targetReps: 5,
    targetSets: 3,
    sets: [{ weightKg: 40, reps: 5 }],
  };
  const withBlock = (block: unknown): string => file({ logs: [{ ...makeLog('a', 1), blocks: [block] }] });

  test.each([
    ['block som null', null],
    ['block som lista', []],
    ['blockIndex saknas', { ...goodBlock, blockIndex: undefined }],
    ['blockIndex negativt', { ...goodBlock, blockIndex: -1 }],
    ['blockIndex som text', { ...goodBlock, blockIndex: '1' }],
    ['okänd kind', { ...goodBlock, kind: 'yoga' }],
    ['kind saknas', { ...goodBlock, kind: undefined }],
    ['okänd feel', { ...goodBlock, feel: 'great' }],
    ['movementIds saknas', { ...goodBlock, movementIds: undefined }],
    ['movementIds som text', { ...goodBlock, movementIds: 'squat' }],
    ['movementIds med tal', { ...goodBlock, movementIds: [1] }],
    ['sets som objekt', { ...goodBlock, sets: {} }],
    ['set som null', { ...goodBlock, sets: [null] }],
    ['set utan weightKg', { ...goodBlock, sets: [{ reps: 5 }] }],
    ['set med weightKg som text', { ...goodBlock, sets: [{ weightKg: '40', reps: 5 }] }],
    ['set med decimala reps', { ...goodBlock, sets: [{ weightKg: 40, reps: 1.5 }] }],
    ['calibrate som text', { ...goodBlock, calibrate: 'ja' }],
    ['targetReps som text', { ...goodBlock, targetReps: '5' }],
    ['targetSets negativt', { ...goodBlock, targetSets: -1 }],
    ['rounds som text', { ...goodBlock, kind: 'amrap', rounds: 'tre' }],
    ['extraItems decimal', { ...goodBlock, kind: 'amrap', extraItems: 0.5 }],
    ['extraReps negativt', { ...goodBlock, kind: 'amrap', extraReps: -2 }],
    ['timeMs som text', { ...goodBlock, kind: 'fortime', timeMs: '12:00' }],
    ['capped som tal', { ...goodBlock, kind: 'fortime', capped: 1 }],
    ['skipped som text', { ...goodBlock, kind: 'fortime', skipped: 'ja' }],
    ['okänd extraUnit', { ...goodBlock, kind: 'amrap', extraReps: 3, extraUnit: 'mil' }],
    ['extraUnit som tal', { ...goodBlock, kind: 'amrap', extraReps: 3, extraUnit: 1 }],
  ])('trasigt block: %s', (_name, block) => {
    expect(parseImport(withBlock(block))).toEqual({ ok: false, error: 'Ett pass i filen har ett trasigt block' });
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

test('parseImport godtar alla blocksorter med och utan valfria fält, även äldre loggar utan targetSets och skipped', () => {
  const blocks = [
    { blockIndex: 0, kind: 'strength', feel: 'easy', movementIds: ['squat'], calibrate: true, targetReps: 5, sets: [] },
    { blockIndex: 1, kind: 'strength', feel: 'ok', movementIds: ['squat'], targetReps: 5, targetSets: 3, sets: [{ weightKg: 42.5, reps: 0 }] },
    { blockIndex: 2, kind: 'amrap', feel: 'hard', movementIds: ['a', 'b'], rounds: 3, extraItems: 1, extraReps: 4 },
    { blockIndex: 6, kind: 'amrap', feel: 'ok', movementIds: ['a', 'row'], rounds: 2, extraItems: 1, extraReps: 150, extraUnit: 'm' },
    { blockIndex: 3, kind: 'fortime', feel: 'ok', movementIds: ['a'], timeMs: 120_000, capped: false, rounds: 1, extraItems: 0, skipped: true },
    { blockIndex: 4, kind: 'emom', feel: 'ok', movementIds: [] },
    { blockIndex: 5, kind: 'interval', feel: 'ok', movementIds: ['a'] },
  ];
  const parsed = parseImport(file({ logs: [{ ...makeLog('a', 1), blocks }] }));
  expect(parsed.ok).toBe(true);
  if (parsed.ok) expect(parsed.file.logs[0]?.blocks).toEqual(blocks);
});

test('importedSettings sätter lastExportAt till filens exportedAt', () => {
  const settings: Settings = { pointer: 2, levels: { squat: 1 }, lastExportAt: 50 };
  const parsed = parseImport(JSON.stringify(buildExport([], settings, 999)));
  expect(parsed.ok).toBe(true);
  if (parsed.ok) expect(importedSettings(parsed.file)).toEqual({ pointer: 2, levels: { squat: 1 }, lastExportAt: 999 });
});

describe('logsForExport', () => {
  test('utan avslutat pass exporteras de sparade loggarna', () => {
    const stored = [makeLog('a', 100)];
    expect(logsForExport(stored, null)).toEqual(stored);
  });

  test('det avslutade passet läggs till de sparade', () => {
    const finished = makeLog('today', 300);
    expect(logsForExport([makeLog('a', 100), makeLog('b', 200)], finished).map((l) => l.id)).toEqual(['a', 'b', 'today']);
  });

  test('en sparad logg med samma id ersätts av det avslutade passet', () => {
    const finished = { ...makeLog('a', 300), finished: false };
    expect(logsForExport([makeLog('a', 100), makeLog('b', 200)], finished)).toEqual([makeLog('b', 200), finished]);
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
