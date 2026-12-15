import type { SessionLog, Settings } from './types';

export const EXPORT_VERSION = 1;
const EXPORT_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;

export interface ExportFile {
  app: 'workoutapp';
  version: 1;
  exportedAt: number;
  logs: SessionLog[];
  settings: Settings;
}

export function buildExport(logs: SessionLog[], settings: Settings, now: number): ExportFile {
  return { app: 'workoutapp', version: EXPORT_VERSION, exportedAt: now, logs, settings };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

const BLOCK_KINDS: readonly string[] = ['warmup', 'strength', 'amrap', 'fortime', 'emom', 'interval'];
const FEELS: readonly string[] = ['easy', 'ok', 'hard'];
const UNITS: readonly string[] = ['reps', 'm', 'kcal', 's'];

function optional(value: unknown, check: (v: unknown) => boolean): boolean {
  return value === undefined || check(value);
}

function isBoolean(value: unknown): boolean {
  return typeof value === 'boolean';
}

function isValidSet(value: unknown): boolean {
  return isRecord(value) && isFiniteNumber(value['weightKg']) && isNonNegativeInteger(value['reps']);
}

function isValidBlock(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const movementIds: unknown = value['movementIds'];
  const sets: unknown = value['sets'];
  return (
    isNonNegativeInteger(value['blockIndex']) &&
    BLOCK_KINDS.includes(value['kind'] as string) &&
    FEELS.includes(value['feel'] as string) &&
    Array.isArray(movementIds) &&
    movementIds.every((id: unknown) => typeof id === 'string') &&
    optional(sets, (v: unknown) => Array.isArray(v) && v.every(isValidSet)) &&
    optional(value['calibrate'], isBoolean) &&
    optional(value['targetReps'], isNonNegativeInteger) &&
    optional(value['targetSets'], isNonNegativeInteger) &&
    optional(value['rounds'], isNonNegativeInteger) &&
    optional(value['extraItems'], isNonNegativeInteger) &&
    optional(value['extraReps'], isNonNegativeInteger) &&
    optional(value['extraUnit'], (v: unknown) => typeof v === 'string' && UNITS.includes(v)) &&
    optional(value['timeMs'], isFiniteNumber) &&
    optional(value['capped'], isBoolean) &&
    optional(value['skipped'], isBoolean)
  );
}

function isValidLog(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value['id'] === 'string' &&
    typeof value['sessionId'] === 'string' &&
    isFiniteNumber(value['startedAt']) &&
    isFiniteNumber(value['endedAt']) &&
    typeof value['finished'] === 'boolean' &&
    typeof value['countsAsDone'] === 'boolean' &&
    typeof value['manual'] === 'boolean' &&
    Array.isArray(value['blocks'])
  );
}

function blocksOf(log: unknown): unknown[] {
  return isRecord(log) && Array.isArray(log['blocks']) ? (log['blocks'] as unknown[]) : [];
}

function isValidSettings(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const levels: unknown = value['levels'];
  return (
    isNonNegativeInteger(value['pointer']) &&
    optional(value['programId'], (v: unknown) => typeof v === 'string') &&
    isRecord(levels) &&
    Object.values(levels).every(isNonNegativeInteger) &&
    (value['lastExportAt'] === null || isFiniteNumber(value['lastExportAt']))
  );
}

export function parseImport(text: string): { ok: true; file: ExportFile } | { ok: false; error: string } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Filen är inte en giltig JSON-fil' };
  }
  if (!isRecord(data) || data['app'] !== 'workoutapp') {
    return { ok: false, error: 'Filen är inte en export från träningsappen' };
  }
  const version: unknown = data['version'];
  if (typeof version !== 'number') {
    return { ok: false, error: 'Filen saknar versionsnummer' };
  }
  if (version > EXPORT_VERSION) {
    return { ok: false, error: 'Filen kommer från en nyare version av appen' };
  }
  const logs: unknown = data['logs'];
  if (!Array.isArray(logs) || !logs.every(isValidLog)) {
    return { ok: false, error: 'Filens träningsloggar är trasiga eller saknas' };
  }
  if (!logs.every((log: unknown) => blocksOf(log).every(isValidBlock))) {
    return { ok: false, error: 'Ett pass i filen har ett trasigt block' };
  }
  const settings: unknown = data['settings'];
  if (!isValidSettings(settings)) {
    return { ok: false, error: 'Filens inställningar är trasiga eller saknas' };
  }
  const exportedAt: unknown = data['exportedAt'];
  return {
    ok: true,
    file: {
      app: 'workoutapp',
      version: EXPORT_VERSION,
      exportedAt: isFiniteNumber(exportedAt) ? exportedAt : 0,
      logs: logs as SessionLog[],
      settings: settings as Settings,
    },
  };
}

export function importedSettings(file: ExportFile): Settings {
  return { ...file.settings, lastExportAt: file.exportedAt };
}

export function logsForExport(stored: SessionLog[], finished: SessionLog | null): SessionLog[] {
  if (finished === null) return stored;
  return [...stored.filter((log: SessionLog) => log.id !== finished.id), finished];
}

export function exportDue(settings: Settings, now: number): boolean {
  return settings.lastExportAt === null || now - settings.lastExportAt > EXPORT_INTERVAL_MS;
}
