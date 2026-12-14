import { DEFAULT_SETTINGS, type SessionLog, type Settings, type Store } from './types';

const LOGS = 'logs';
const KV = 'kv';
const ACTIVE_KEY = 'active';
const SETTINGS_KEY = 'settings';

function toError(cause: unknown, fallback: string): Error {
  return cause instanceof Error ? cause : new Error(fallback);
}

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = (): void => resolve(req.result);
    req.onerror = (): void => reject(toError(req.error, 'Läsningen från databasen misslyckades'));
  });
}

function write(db: IDBDatabase, stores: string[], queue: (tx: IDBTransaction) => void): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const tx: IDBTransaction = db.transaction(stores, 'readwrite');
    tx.oncomplete = (): void => resolve();
    tx.onabort = (): void => reject(toError(tx.error, 'Skrivningen till databasen avbröts'));
    try {
      queue(tx);
    } catch (e) {
      tx.abort();
      reject(toError(e, 'Skrivningen till databasen misslyckades'));
    }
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
      req.onsuccess = (): void => {
        const db: IDBDatabase = req.result;
        db.onversionchange = (): void => {
          db.close();
          dbPromise = null;
        };
        db.onclose = (): void => {
          dbPromise = null;
        };
        resolve(db);
      };
      req.onerror = (): void => {
        dbPromise = null;
        reject(toError(req.error, 'Databasen kunde inte öppnas'));
      };
    });
    return dbPromise;
  }

  async function readKv(key: string): Promise<unknown> {
    const db: IDBDatabase = await open();
    return request<unknown>(db.transaction(KV, 'readonly').objectStore(KV).get(key));
  }

  async function writeKv(key: string, value: unknown): Promise<void> {
    const db: IDBDatabase = await open();
    await write(db, [KV], (tx) => {
      tx.objectStore(KV).put(value, key);
    });
  }

  return {
    async getLogs(): Promise<SessionLog[]> {
      const db: IDBDatabase = await open();
      const all: SessionLog[] = await request<SessionLog[]>(db.transaction(LOGS, 'readonly').objectStore(LOGS).getAll());
      return all.sort((a, b) => a.endedAt - b.endedAt);
    },
    async putLog(log: SessionLog): Promise<void> {
      const db: IDBDatabase = await open();
      await write(db, [LOGS], (tx) => {
        tx.objectStore(LOGS).put(log);
      });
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
      await write(db, [LOGS, KV], (tx) => {
        const logStore: IDBObjectStore = tx.objectStore(LOGS);
        logStore.clear();
        for (const log of logs) logStore.put(log);
        tx.objectStore(KV).put(settings, SETTINGS_KEY);
      });
    },
  };
}
