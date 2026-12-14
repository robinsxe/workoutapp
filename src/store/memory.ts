import { DEFAULT_SETTINGS, type SessionLog, type Settings, type Store } from './types';

export function createMemoryStore(): Store {
  const logs = new Map<string, SessionLog>();
  let active: unknown = null;
  let settings: Settings = structuredClone(DEFAULT_SETTINGS);

  return {
    getLogs(): Promise<SessionLog[]> {
      const sorted: SessionLog[] = [...logs.values()].sort((a, b) => a.endedAt - b.endedAt);
      return Promise.resolve(structuredClone(sorted));
    },
    putLog(log: SessionLog): Promise<void> {
      logs.set(log.id, structuredClone(log));
      return Promise.resolve();
    },
    getActive<T>(): Promise<T | null> {
      return Promise.resolve(structuredClone(active) as T | null);
    },
    setActive<T>(value: T | null): Promise<void> {
      active = structuredClone(value);
      return Promise.resolve();
    },
    getSettings(): Promise<Settings> {
      return Promise.resolve(structuredClone(settings));
    },
    setSettings(s: Settings): Promise<void> {
      settings = structuredClone(s);
      return Promise.resolve();
    },
    replaceAll(newLogs: SessionLog[], newSettings: Settings): Promise<void> {
      const copies: SessionLog[] = structuredClone(newLogs);
      const copiedSettings: Settings = structuredClone(newSettings);
      logs.clear();
      for (const log of copies) logs.set(log.id, log);
      settings = copiedSettings;
      return Promise.resolve();
    },
    finishSession(log: SessionLog, newSettings: Settings): Promise<void> {
      let copy: SessionLog;
      let copiedSettings: Settings;
      try {
        copy = structuredClone(log);
        copiedSettings = structuredClone(newSettings);
      } catch (e) {
        return Promise.reject(e instanceof Error ? e : new Error('Passet kunde inte sparas'));
      }
      logs.set(copy.id, copy);
      settings = copiedSettings;
      active = null;
      return Promise.resolve();
    },
  };
}
