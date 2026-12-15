import type { Block, Unit } from '../content/types';

export type Feel = 'easy' | 'ok' | 'hard';
export interface SetLog { weightKg: number; reps: number }
export interface BlockLog {
  blockIndex: number;
  kind: Block['kind'];
  feel: Feel;
  movementIds: string[];
  calibrate?: boolean;
  targetReps?: number;
  targetSets?: number;
  sets?: SetLog[];
  rounds?: number;
  extraItems?: number;
  extraReps?: number;
  extraUnit?: Unit;
  timeMs?: number;
  capped?: boolean;
  skipped?: boolean;
}
export interface SessionLog {
  id: string;
  sessionId: string;
  startedAt: number;
  endedAt: number;
  finished: boolean;
  countsAsDone: boolean;
  manual: boolean;
  blocks: BlockLog[];
}
export interface Settings { pointer: number; levels: Record<string, number>; lastExportAt: number | null; programId?: string }

export const DEFAULT_SETTINGS: Settings = { pointer: 0, levels: {}, lastExportAt: null };

export interface Store {
  getLogs(): Promise<SessionLog[]>;
  putLog(log: SessionLog): Promise<void>;
  getActive<T>(): Promise<T | null>;
  setActive<T>(active: T | null): Promise<void>;
  getSettings(): Promise<Settings>;
  setSettings(s: Settings): Promise<void>;
  replaceAll(logs: SessionLog[], settings: Settings): Promise<void>;
  finishSession(log: SessionLog, settings: Settings): Promise<void>;
}
