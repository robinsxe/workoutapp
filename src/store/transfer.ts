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

function isValidSettings(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const levels: unknown = value['levels'];
  return (
    isNonNegativeInteger(value['pointer']) &&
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

export function exportDue(settings: Settings, now: number): boolean {
  return settings.lastExportAt === null || now - settings.lastExportAt > EXPORT_INTERVAL_MS;
}
