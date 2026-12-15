import { movementFor } from '../content/lookup';
import type { Block, Chain, Content, Load, Movement, Program, Session, Unit, WorkItem } from '../content/types';
import type { BlockResult, BlockView } from '../engine/block';
import { finish, nextPointer, sessionFingerprint, type ActiveSession } from '../flow/session';
import { exportDue, logsForExport } from '../store/transfer';
import type { BlockLog, Feel, SessionLog, SetLog, Settings } from '../store/types';
import { hasWorkingWeight, suggestWeight } from '../suggest/strength';
import { parseCount, parseKg } from './parse';

export type PhaseKey = 'countdown' | 'work' | 'rest' | 'warning' | 'done';

export const FEEL_LABEL: Record<Feel, string> = { easy: 'För lätt', ok: 'Lagom', hard: 'För tungt' };

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatClock(ms: number, direction: 'up' | 'down'): string {
  const clamped: number = Math.max(ms, 0);
  const total: number = direction === 'down' ? Math.ceil(clamped / 1000) : Math.floor(clamped / 1000);
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

export function sessionChanged(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) !== JSON.stringify(b);
}

export function phaseKey(view: BlockView): PhaseKey {
  return view.warning ? 'warning' : view.phase;
}

export function formatKg(kg: number): string {
  return String(kg).replace('.', ',');
}

function movementById(content: Content, id: string): Movement | null {
  return content.movements.find((m: Movement) => m.id === id) ?? null;
}

export function suggestedKg(content: Content, block: Extract<Block, { kind: 'strength' }>, logs: SessionLog[]): number | null {
  const movement: Movement | null = movementById(content, block.movementId);
  return movement === null || movement.load === null ? null : suggestWeight(movement.id, movement.load, logs);
}

export function formatLoad(kg: number, load: Load): string {
  return load.pair === true ? `2 × ${formatKg(kg)} kg` : `${formatKg(kg)} kg`;
}

export function wodKg(load: Load | null, week: number): number | null {
  if (load === null || load.wodKg === undefined) return null;
  return week <= 4 ? load.wodKg[0] : load.wodKg[1];
}

const BAR_KG = 20;

function isBarbell(load: Load): boolean {
  return load.minKg === BAR_KG && load.pair !== true;
}

export function strengthTarget(content: Content, block: Extract<Block, { kind: 'strength' }>, logs: SessionLog[]): string {
  const reps: string = `${String(block.reps)} reps`;
  const movement: Movement | null = movementById(content, block.movementId);
  if (movement === null || movement.load === null) return reps;
  const kg: number | null = suggestedKg(content, block, logs);
  if (block.calibrate) {
    return kg !== null && hasWorkingWeight(movement.id, logs) ? `${reps} · öka till ${formatLoad(kg, movement.load)}` : `${reps} · öka vikten`;
  }
  return kg === null ? `${reps} · välj vikt` : `${reps} · ${formatLoad(kg, movement.load)}`;
}

const UNIT_TEXT: Record<Unit, string> = { reps: '', m: ' m', kcal: ' kcal', s: ' s' };
const UNIT_LABEL: Record<Unit, string> = { reps: 'Reps', m: 'Meter', kcal: 'Kalorier', s: 'Sekunder' };
const UNIT_SHORT: Record<Unit, string> = { reps: 'reps', m: 'm', kcal: 'kcal', s: 's' };

export function extraLabel(block: Block, itemIndex: number): string {
  if (block.kind === 'strength' || block.kind === 'warmup') return UNIT_LABEL.reps;
  return UNIT_LABEL[block.items[itemIndex]?.unit ?? 'reps'];
}

function itemText(item: WorkItem, movement: Movement, week: number | undefined): string {
  const kg: number | null = week === undefined ? null : wodKg(movement.load, week);
  const weight: string = kg === null || movement.load === null ? '' : ` · ${formatLoad(kg, movement.load)}`;
  if (item.reps === undefined) return `${movement.name}${weight}`;
  const unit: Unit = item.unit ?? 'reps';
  const factor: number = unit === 'reps' ? (movement.repFactor ?? 1) : 1;
  const count: number = Math.max(1, Math.round(item.reps * factor));
  return `${String(count)}${UNIT_TEXT[unit]} ${movement.name}${weight}`;
}

export function visibleFrom(block: Block, view: BlockView): number {
  return block.kind === 'warmup' ? Math.min(view.itemIndex, block.items.length - 1) : 0;
}

export function levelChains(chains: Chain[]): Chain[] {
  return chains.filter((chain: Chain) => chain.movementIds.length > 1);
}

export function currentMovement(content: Content, block: Block, levels: Record<string, number>, itemIndex: number): Movement | null {
  if (block.kind === 'strength') return movementById(content, block.movementId);
  if (block.kind === 'warmup') {
    const item = block.items[itemIndex];
    return item === undefined ? null : movementById(content, item.movementId);
  }
  const item = block.items[itemIndex];
  return item === undefined ? null : movementFor(content, item.chainId, levels[item.chainId] ?? 0);
}

export function blockTitle(content: Content, session: Session, blockIndex: number): string {
  const block: Block | undefined = session.blocks[blockIndex];
  if (block === undefined) return '';
  const wod: number = session.blocks
    .slice(0, blockIndex + 1)
    .filter((b: Block) => b.kind !== 'warmup' && b.kind !== 'strength').length;
  switch (block.kind) {
    case 'warmup':
      return 'Uppvärmning';
    case 'strength': {
      const name: string = movementById(content, block.movementId)?.name ?? block.movementId;
      return `Styrka · ${name} ${String(block.sets)} × ${String(block.reps)}${block.calibrate ? ' · startmätning' : ''}`;
    }
    case 'amrap':
      return `WOD ${String(wod)} · AMRAP ${String(block.minutes)} min`;
    case 'fortime':
      return `WOD ${String(wod)} · ${String(block.rounds)} varv på tid, maxtid ${String(block.capMinutes)} min`;
    case 'emom':
      return `WOD ${String(wod)} · EMOM ${String(block.minutes)} min`;
    case 'interval':
      return `WOD ${String(wod)} · Intervall ${String(block.rounds)} × ${String(block.workSec)} s arbete / ${String(block.restSec)} s vila`;
  }
}

function sessionOf(content: Content, log: SessionLog): Session | undefined {
  return content.sessions.find((s: Session) => s.id === log.sessionId);
}

export function logTitle(content: Content, log: SessionLog): string {
  const session: Session | undefined = sessionOf(content, log);
  return session === undefined ? 'Pass ur ett äldre program' : `Vecka ${String(session.week)}, pass ${String(session.number)}`;
}

const KIND_LABEL: Record<Block['kind'], string> = {
  warmup: 'Uppvärmning',
  strength: 'Styrka',
  amrap: 'AMRAP',
  fortime: 'På tid',
  emom: 'EMOM',
  interval: 'Intervall',
};

export function logBlockLabel(content: Content, log: SessionLog, b: BlockLog): string {
  const session: Session | undefined = sessionOf(content, log);
  if (session !== undefined && session.blocks[b.blockIndex]?.kind === b.kind) return blockTitle(content, session, b.blockIndex);
  if (b.kind !== 'strength') return KIND_LABEL[b.kind];
  const id: string = b.movementIds[0] ?? '';
  return `${KIND_LABEL.strength} · ${movementById(content, id)?.name ?? id}`;
}

export function itemLines(content: Content, block: Block, levels: Record<string, number>, week?: number): string[] {
  if (block.kind === 'strength') return [];
  if (block.kind === 'warmup') return block.items.map((item) => item.text);
  return block.items.map((item) => itemText(item, movementFor(content, item.chainId, levels[item.chainId] ?? 0), week));
}

export interface PrepLoads {
  strength: string[];
  wod: string[];
}

export function prepLoadRows(content: Content, session: Session, levels: Record<string, number>, logs: SessionLog[]): PrepLoads {
  let barExplained: boolean = false;
  const total = (load: Load, text: string): string => {
    if (!isBarbell(load)) return text;
    if (barExplained) return `${text} totalt`;
    barExplained = true;
    return `${text} totalt, stången väger ${String(BAR_KG)} kg`;
  };
  const totalNote = (load: Load): string => {
    if (!isBarbell(load)) return '';
    if (barExplained) return ' (totalvikt)';
    barExplained = true;
    return ` (totalvikt, stången väger ${String(BAR_KG)} kg)`;
  };
  const strength: string[] = [];
  for (const block of session.blocks) {
    if (block.kind !== 'strength') continue;
    const movement: Movement | null = movementById(content, block.movementId);
    const name: string = movement?.name ?? block.movementId;
    const load: Load | null = movement?.load ?? null;
    const kg: number | null = suggestedKg(content, block, logs);
    if (load === null) continue;
    if (block.calibrate && kg !== null && hasWorkingWeight(block.movementId, logs)) {
      strength.push(`${name}: öka set för set till ${total(load, formatLoad(kg, load))}`);
    } else if (block.calibrate) {
      const hint: string = kg === null ? totalNote(load) : ` (förslag: ${total(load, formatLoad(kg, load))})`;
      strength.push(`${name}: startmätning, öka vikten set för set${hint}`);
    } else if (kg === null) {
      strength.push(`${name}: välj en vikt du klarar ${String(block.reps)} reps med${totalNote(load)}`);
    } else {
      strength.push(`${name}: ${total(load, formatLoad(kg, load))}`);
    }
  }
  const wod: string[] = [];
  const seen: string[] = [];
  for (const block of session.blocks) {
    if (block.kind === 'strength' || block.kind === 'warmup') continue;
    for (const item of block.items) {
      const movement: Movement = movementFor(content, item.chainId, levels[item.chainId] ?? 0);
      const kg: number | null = wodKg(movement.load, session.week);
      if (kg === null || movement.load === null || seen.includes(movement.id)) continue;
      seen.push(movement.id);
      wod.push(`WOD · ${movement.name}: ${total(movement.load, formatLoad(kg, movement.load))}`);
    }
  }
  return { strength, wod };
}

export function tapPrompt(block: Block, view: BlockView): string | null {
  if (view.phase === 'countdown' || view.phase === 'done') return null;
  switch (block.kind) {
    case 'amrap':
    case 'fortime':
      return 'Tryck var som helst: nästa rörelse';
    case 'warmup':
      return 'Tryck var som helst: nästa övning';
    case 'strength':
      return view.phase === 'work' ? 'Tryck var som helst: setet klart' : 'Tryck var som helst: börja nästa set';
    default:
      return null;
  }
}

function ordinal(index: number, count: number): string {
  return `${String(Math.min(index + 1, count))} av ${String(count)}`;
}

export function progressText(block: Block, view: BlockView): string {
  if (view.phase === 'countdown') return 'Gör dig redo';
  if (view.phase === 'done') return 'Klart';
  switch (block.kind) {
    case 'warmup':
      return `Övning ${ordinal(view.itemIndex, block.items.length)}`;
    case 'strength':
      return view.phase === 'rest' ? `Vila · nästa set ${ordinal(view.round, block.sets)}` : `Set ${ordinal(view.round, block.sets)}`;
    case 'amrap':
      return `Varv ${String(view.round + 1)}`;
    case 'fortime':
      return `Varv ${ordinal(view.round, block.rounds)}`;
    case 'emom':
      return `Minut ${ordinal(view.round, block.minutes)}`;
    case 'interval':
      return `Runda ${ordinal(view.round, block.rounds)} · ${view.phase === 'rest' ? 'vila' : 'arbete'}`;
  }
}

export function clockCaption(block: Block, view: BlockView): string {
  if (view.phase === 'countdown') return 'till start';
  if (view.phase === 'done') return 'klart';
  switch (block.kind) {
    case 'warmup':
      return 'tid';
    case 'strength':
      return view.phase === 'rest' ? 'vila kvar' : 'set pågår';
    case 'amrap':
      return `kvar av ${formatClock(block.minutes * 60_000, 'down')}`;
    case 'fortime':
      return `maxtid ${formatClock(block.capMinutes * 60_000, 'down')}`;
    case 'emom':
      return 'kvar av minuten';
    case 'interval':
      return view.phase === 'rest' ? 'vila kvar' : 'arbete kvar';
  }
}

export function suggestedSessionId(program: Program, settings: Settings): string | undefined {
  return program.sessionIds[settings.pointer] ?? program.sessionIds[0];
}

export interface WeekGroup {
  week: number;
  sessions: Session[];
}

export function sessionsByWeek(content: Content): WeekGroup[] {
  const groups: WeekGroup[] = [];
  for (const id of content.program.sessionIds) {
    const session: Session | undefined = content.sessions.find((s: Session) => s.id === id);
    if (session === undefined) continue;
    const group: WeekGroup | undefined = groups.find((g: WeekGroup) => g.week === session.week);
    if (group === undefined) groups.push({ week: session.week, sessions: [session] });
    else group.sessions.push(session);
  }
  return groups;
}

export function sessionMovementNames(content: Content, session: Session, levels: Record<string, number>): string[] {
  const names: string[] = [];
  for (const block of session.blocks) {
    if (block.kind === 'warmup') continue;
    const movements: (Movement | null)[] =
      block.kind === 'strength'
        ? [movementById(content, block.movementId)]
        : block.items.map((item) => movementFor(content, item.chainId, levels[item.chainId] ?? 0));
    for (const m of movements) {
      if (m !== null && !names.includes(m.name)) names.push(m.name);
    }
  }
  return names;
}

export function buildSets(rows: { weight: string; reps: string }[]): { sets: SetLog[]; invalid: boolean[] } {
  const sets: SetLog[] = [];
  const invalid: boolean[] = rows.map((row) => {
    const weightKg: number | null = parseKg(row.weight);
    const reps: number | null = row.reps.trim() === '' ? 0 : parseCount(row.reps);
    if (weightKg === null || reps === null) return true;
    sets.push({ weightKg, reps });
    return false;
  });
  return { sets, invalid };
}

export interface AmrapCounts {
  rounds: number;
  extraItems: number;
  invalid: { rounds: boolean; extraItems: boolean };
}

export function amrapCounts(
  fields: { rounds: string; extraItems: string },
  engine: { rounds: number; extraItems: number },
  itemCount: number,
): AmrapCounts {
  const rounds: number | null = parseCount(fields.rounds);
  const parsedItems: number | null = parseCount(fields.extraItems);
  const extraItems: number | null = parsedItems !== null && parsedItems < itemCount ? parsedItems : null;
  return {
    rounds: rounds ?? engine.rounds,
    extraItems: extraItems ?? engine.extraItems,
    invalid: { rounds: rounds === null, extraItems: extraItems === null },
  };
}

function roundsText(rounds: number, extraItems: number): string {
  if (extraItems === 0) return `${String(rounds)} varv`;
  return `${String(rounds)} varv + ${String(extraItems)} ${extraItems === 1 ? 'rörelse' : 'rörelser'}`;
}

export function blockResultText(b: BlockLog): string {
  switch (b.kind) {
    case 'strength': {
      const sets: SetLog[] = b.sets ?? [];
      if (sets.length === 0) return 'inga set loggade';
      return sets.map((s: SetLog) => `${formatKg(s.weightKg)} kg × ${String(s.reps)}`).join(', ');
    }
    case 'amrap': {
      const base: string = roundsText(b.rounds ?? 0, b.extraItems ?? 0);
      return b.extraReps === undefined ? base : `${base} + ${String(b.extraReps)} ${UNIT_SHORT[b.extraUnit ?? 'reps']}`;
    }
    case 'fortime': {
      if (b.skipped === true) return `avbruten efter ${String(b.rounds ?? 0)} varv`;
      const time: string = formatClock(b.timeMs ?? 0, 'up');
      return b.capped === true ? `maxtid ${time}, ${roundsText(b.rounds ?? 0, b.extraItems ?? 0)}` : time;
    }
    default:
      return 'genomfört';
  }
}

export function forTimeLogText(result: BlockResult): string {
  if (result.skipped === true) return `Avbrutet efter ${String(result.rounds ?? 0)} varv`;
  return `${formatClock(result.timeMs ?? 0, 'up')}${result.capped === true ? ' (maxtid)' : ''}`;
}

export function finishedExport(
  program: Program,
  logs: SessionLog[],
  settings: Settings,
  active: ActiveSession,
  now: number,
): { logs: SessionLog[]; settings: Settings } {
  const finished: SessionLog = finish(active, true, now);
  return {
    logs: logsForExport(logs, finished),
    settings: { ...settings, pointer: nextPointer(program, settings, finished) },
  };
}

export interface WeightSeries {
  movementId: string;
  name: string;
  entries: { endedAt: number; weightKg: number }[];
}

export function weightHistory(content: Content, logs: SessionLog[]): WeightSeries[] {
  const ordered: SessionLog[] = [...logs].sort((a: SessionLog, b: SessionLog) => a.endedAt - b.endedAt);
  const series: WeightSeries[] = [];
  for (const movement of content.movements.filter((m: Movement) => m.load !== null)) {
    const entries: { endedAt: number; weightKg: number }[] = [];
    for (const log of ordered) {
      for (const b of log.blocks) {
        const sets: SetLog[] = (b.sets ?? []).filter((s: SetLog) => s.reps > 0);
        if (b.kind !== 'strength' || !b.movementIds.includes(movement.id) || sets.length === 0) continue;
        entries.push({ endedAt: log.endedAt, weightKg: Math.max(...sets.map((s: SetLog) => s.weightKg)) });
      }
    }
    if (entries.length > 0) series.push({ movementId: movement.id, name: movement.name, entries });
  }
  return series;
}

export function exportReminder(settings: Settings, now: number): string | null {
  if (!exportDue(settings, now)) return null;
  return settings.lastExportAt === null
    ? 'Loggen har aldrig exporterats.'
    : 'Det har gått mer än en vecka sedan loggen exporterades.';
}

export const ARM_GUARD_MS = 500;

export function armPress(armedAt: number | null, now: number): 'arm' | 'confirm' | 'ignore' {
  if (armedAt === null) return 'arm';
  return now - armedAt < ARM_GUARD_MS ? 'ignore' : 'confirm';
}

export function wantsWake(content: Content, active: ActiveSession | null): boolean {
  return active !== null && active.stage !== 'summary' && checkActive(content, active).state === 'ok';
}

export function brokenActiveText(content: Content, active: ActiveSession): string | null {
  const session: Session | undefined = content.sessions.find((s: Session) => s.id === active.sessionId);
  if (session === undefined) return `Passet ${active.sessionId} finns inte längre i programmet.`;
  if (active.fingerprint !== undefined && active.fingerprint !== sessionFingerprint(session)) {
    return `Passet ${active.sessionId} har ändrats i en ny version av appen sedan det startades.`;
  }
  const needsBlock: boolean = active.stage === 'block' || active.stage === 'log';
  if (needsBlock && session.blocks[active.blockIndex] === undefined) {
    return `Passet ${active.sessionId} har ändrats och block ${String(active.blockIndex + 1)} finns inte längre.`;
  }
  return null;
}

export type ActiveCheck = { state: 'ok' } | { state: 'drop' } | { state: 'broken'; text: string; canSave: boolean };

export function checkActive(content: Content, active: ActiveSession): ActiveCheck {
  const text: string | null = brokenActiveText(content, active);
  if (text === null) return { state: 'ok' };
  const session: Session | undefined = content.sessions.find((s: Session) => s.id === active.sessionId);
  if (session !== undefined && active.stage === 'prep' && active.blocks.length === 0) return { state: 'drop' };
  return { state: 'broken', text, canSave: active.blocks.length > 0 };
}

export function exportFileName(now: number): string {
  const d: Date = new Date(now);
  return `traningslogg-${String(d.getFullYear())}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
}
