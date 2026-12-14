import { describe, expect, test } from 'vitest';
import { createMemoryStore } from '../src/store/memory';
import { DEFAULT_SETTINGS, type SessionLog, type Settings } from '../src/store/types';

function makeLog(id: string, endedAt: number): SessionLog {
  return {
    id,
    sessionId: 's1',
    startedAt: endedAt - 1000,
    endedAt,
    finished: true,
    countsAsDone: true,
    manual: false,
    blocks: [],
  };
}

describe('memory store', () => {
  test('putLog med samma id skriver över, getLogs sorterar på endedAt', async () => {
    const store = createMemoryStore();
    await store.putLog(makeLog('b', 200));
    await store.putLog(makeLog('a', 100));
    await store.putLog(makeLog('c', 300));
    await store.putLog({ ...makeLog('b', 200), finished: false });
    const logs = await store.getLogs();
    expect(logs.map((l) => l.id)).toEqual(['a', 'b', 'c']);
    expect(logs[1]?.finished).toBe(false);
  });

  test('getSettings ger DEFAULT_SETTINGS när inget sparats', async () => {
    const store = createMemoryStore();
    expect(await store.getSettings()).toEqual(DEFAULT_SETTINGS);
  });

  test('setSettings sparar och getSettings ger tillbaka', async () => {
    const store = createMemoryStore();
    const settings: Settings = { pointer: 3, levels: { squat: 2 }, lastExportAt: 5 };
    await store.setSettings(settings);
    expect(await store.getSettings()).toEqual(settings);
  });

  test('getActive ger null när inget sparats', async () => {
    expect(await createMemoryStore().getActive()).toBeNull();
  });

  test('setActive sparar och setActive(null) tömmer', async () => {
    const store = createMemoryStore();
    await store.setActive({ step: 2 });
    expect(await store.getActive<{ step: number }>()).toEqual({ step: 2 });
    await store.setActive(null);
    expect(await store.getActive()).toBeNull();
  });

  test('replaceAll ersätter loggar och inställningar', async () => {
    const store = createMemoryStore();
    await store.putLog(makeLog('old', 1));
    const settings: Settings = { pointer: 1, levels: {}, lastExportAt: null };
    await store.replaceAll([makeLog('new', 2)], settings);
    expect((await store.getLogs()).map((l) => l.id)).toEqual(['new']);
    expect(await store.getSettings()).toEqual(settings);
  });

  test('finishSession sparar loggen, skriver inställningarna och tömmer det pågående passet', async () => {
    const store = createMemoryStore();
    await store.putLog(makeLog('old', 1));
    await store.setActive({ step: 3 });
    const settings: Settings = { pointer: 2, levels: { pull: 1 }, lastExportAt: 9 };
    await store.finishSession(makeLog('new', 2), settings);
    expect((await store.getLogs()).map((l) => l.id)).toEqual(['old', 'new']);
    expect(await store.getSettings()).toEqual(settings);
    expect(await store.getActive()).toBeNull();
  });

  test('finishSession som misslyckas ändrar ingenting', async () => {
    const store = createMemoryStore();
    await store.putLog(makeLog('old', 1));
    await store.setActive({ step: 3 });
    const before: Settings = { pointer: 1, levels: {}, lastExportAt: null };
    await store.setSettings(before);
    const unclonable = { ...makeLog('new', 2), blocks: [() => undefined] } as unknown as SessionLog;
    await expect(store.finishSession(unclonable, { pointer: 2, levels: {}, lastExportAt: null })).rejects.toThrow();
    expect((await store.getLogs()).map((l) => l.id)).toEqual(['old']);
    expect(await store.getSettings()).toEqual(before);
    expect(await store.getActive<{ step: number }>()).toEqual({ step: 3 });
  });

  test('lagret delar inga objektreferenser med anroparen', async () => {
    const store = createMemoryStore();
    const log = makeLog('a', 1);
    await store.putLog(log);
    log.finished = false;
    const first = await store.getLogs();
    expect(first[0]?.finished).toBe(true);
    if (first[0]) first[0].finished = false;
    expect((await store.getLogs())[0]?.finished).toBe(true);

    const settings: Settings = { pointer: 0, levels: { a: 1 }, lastExportAt: null };
    await store.setSettings(settings);
    settings.levels['a'] = 9;
    const got = await store.getSettings();
    expect(got.levels['a']).toBe(1);
    got.levels['a'] = 7;
    expect((await store.getSettings()).levels['a']).toBe(1);

    const active = { n: 1 };
    await store.setActive(active);
    active.n = 2;
    expect(await store.getActive<{ n: number }>()).toEqual({ n: 1 });
  });

  test('getSettings ger inte tillbaka DEFAULT_SETTINGS-objektet självt', async () => {
    const got = await createMemoryStore().getSettings();
    got.levels['x'] = 1;
    expect(DEFAULT_SETTINGS.levels).toEqual({});
  });
});
