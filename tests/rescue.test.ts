import { expect, test } from 'vitest';
import { createMemoryStore } from '../src/store/memory';
import type { SessionLog, Settings, Store } from '../src/store/types';
import { exportFromStore } from '../src/ui/rescue';

const saved: Settings = { pointer: 3, levels: { pull: 1 }, lastExportAt: 5 };

function logOf(id: string): SessionLog {
  return { id, sessionId: 's1', startedAt: 0, endedAt: 1, finished: true, countsAsDone: true, manual: false, blocks: [] };
}

async function filled(): Promise<Store> {
  const store: Store = createMemoryStore();
  await store.setSettings(saved);
  await store.putLog(logOf('a'));
  return store;
}

test('lyckad export skickar sparad logg och inställningar och sätter lastExportAt', async () => {
  const store: Store = await filled();
  const sent: { logs: SessionLog[]; settings: Settings; now: number }[] = [];
  const message: string | null = await exportFromStore(
    store,
    (logs: SessionLog[], settings: Settings, now: number) => {
      sent.push({ logs, settings, now });
      return Promise.resolve('done');
    },
    1000,
  );
  expect(message).toBe('Loggen är exporterad.');
  expect(sent).toEqual([{ logs: [logOf('a')], settings: saved, now: 1000 }]);
  expect(await store.getSettings()).toEqual({ ...saved, lastExportAt: 1000 });
});

test('avbruten export ändrar ingenting', async () => {
  const store: Store = await filled();
  expect(await exportFromStore(store, () => Promise.resolve('cancelled'), 1000)).toBeNull();
  expect(await store.getSettings()).toEqual(saved);
});

test('misslyckad export ger felmeddelandet', async () => {
  const store: Store = await filled();
  expect(await exportFromStore(store, () => Promise.reject(new Error('nej')), 1000)).toBe('Exporten misslyckades. Försök igen.');
  expect(await store.getSettings()).toEqual(saved);
});

test('om lastExportAt inte går att spara är exporten ändå lyckad', async () => {
  const store: Store = await filled();
  const broken: Store = { ...store, setSettings: () => Promise.reject(new Error('låst')) };
  expect(await exportFromStore(broken, () => Promise.resolve('done'), 1000)).toBe('Loggen är exporterad.');
});

test('ett sparande som hänger sig eller kastar döljer inte en lyckad export', async () => {
  const store: Store = await filled();
  const hanging: Store = { ...store, setSettings: () => new Promise<void>(() => undefined) };
  expect(await exportFromStore(hanging, () => Promise.resolve('done'), 1000)).toBe('Loggen är exporterad.');
  const throwing: Store = {
    ...store,
    setSettings: () => {
      throw new Error('stängd');
    },
  };
  expect(await exportFromStore(throwing, () => Promise.resolve('done'), 1000)).toBe('Loggen är exporterad.');
});

test('om lagret inte går att läsa misslyckas exporten', async () => {
  const store: Store = await filled();
  const broken: Store = { ...store, getLogs: () => Promise.reject(new Error('trasig')) };
  expect(await exportFromStore(broken, () => Promise.resolve('done'), 1000)).toBe('Exporten misslyckades. Försök igen.');
});
