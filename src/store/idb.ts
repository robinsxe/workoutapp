import { DEFAULT_SETTINGS, type SessionLog, type Settings, type Store } from './types';

const LOGS = 'logs';
const KV = 'kv';
const ACTIVE_KEY = 'active';
const SETTINGS_KEY = 'settings';

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = (): void => resolve(req.result);
    req.onerror = (): void => reject(req.error);
  });
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = (): void => resolve();
    tx.onerror = (): void => reject(tx.error);
    tx.onabort = (): void => reject(tx.error ?? new Error('Transaktionen avbröts'));
  });
}

export function createIdbStore(dbName: string = 'workoutapp'): Store {
  let dbPromise: Promise<IDBDatabase> | null = null;

  function open(): Promise<IDBDatabase> {
    dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
      const req: IDBOpenDBRequest = indexedDB.open(dbName, 1);
      req.onupgradeneeded = (): void => {
        req.result.createObjectStore(LOGS, { keyPath: 'id' });
        req.result.createObjectStore(KV);
      };
      req.onsuccess = (): void => resolve(req.result);
      req.onerror = (): void => reject(req.error);
      req.onblocked = (): void => reject(new Error('Databasen är blockerad av en annan flik'));
    });
    return dbPromise;
  }

  async function readKv(key: string): Promise<unknown> {
    const db: IDBDatabase = await open();
    return request<unknown>(db.transaction(KV, 'readonly').objectStore(KV).get(key));
  }

  async function writeKv(key: string, value: unknown): Promise<void> {
    const db: IDBDatabase = await open();
    const tx: IDBTransaction = db.transaction(KV, 'readwrite');
    tx.objectStore(KV).put(value, key);
    await done(tx);
  }

  return {
    async getLogs(): Promise<SessionLog[]> {
      const db: IDBDatabase = await open();
      const all: SessionLog[] = await request<SessionLog[]>(db.transaction(LOGS, 'readonly').objectStore(LOGS).getAll());
      return all.sort((a, b) => a.endedAt - b.endedAt);
    },
    async putLog(log: SessionLog): Promise<void> {
      const db: IDBDatabase = await open();
      const tx: IDBTransaction = db.transaction(LOGS, 'readwrite');
      tx.objectStore(LOGS).put(log);
      await done(tx);
    },
    async getActive<T>(): Promise<T | null> {
      const value: unknown = await readKv(ACTIVE_KEY);
      return (value ?? null) as T | null;
    },
    async setActive<T>(active: T | null): Promise<void> {
      await writeKv(ACTIVE_KEY, active);
    },
    async getSettings(): Promise<Settings> {
      const value: unknown = await readKv(SETTINGS_KEY);
      return (value as Settings | undefined) ?? structuredClone(DEFAULT_SETTINGS);
    },
    async setSettings(s: Settings): Promise<void> {
      await writeKv(SETTINGS_KEY, s);
    },
    async replaceAll(logs: SessionLog[], settings: Settings): Promise<void> {
      const db: IDBDatabase = await open();
      const tx: IDBTransaction = db.transaction([LOGS, KV], 'readwrite');
      const logStore: IDBObjectStore = tx.objectStore(LOGS);
      logStore.clear();
      for (const log of logs) logStore.put(log);
      tx.objectStore(KV).put(settings, SETTINGS_KEY);
      await done(tx);
    },
  };
}
