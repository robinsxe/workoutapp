import { movementFor } from '../content/lookup';
import type { Block, Content, Program, Session, Unit } from '../content/types';
import { advance, resultOf, startBlock, type BlockEvent, type BlockState } from '../engine/block';
import type { BlockLog, Feel, SessionLog, SetLog, Settings } from '../store/types';

export type Stage = 'prep' | 'block' | 'log' | 'summary';

export interface ActiveSession {
  logId: string;
  sessionId: string;
  manual: boolean;
  startedAt: number;
  stage: Stage;
  blockIndex: number;
  blockState: BlockState | null;
  levels: Record<string, number>;
  blocks: BlockLog[];
  fingerprint?: string;
}

export interface LogInput {
  feel: Feel;
  sets?: SetLog[];
  rounds?: number;
  extraItems?: number;
  extraReps?: number;
}

function findSession(content: Content, sessionId: string): Session {
  const session: Session | undefined = content.sessions.find((candidate) => candidate.id === sessionId);
  if (session === undefined) {
    throw new Error(`Okänt pass: ${sessionId}`);
  }
  return session;
}

function blockAt(content: Content, a: ActiveSession): Block {
  const block: Block | undefined = findSession(content, a.sessionId).blocks[a.blockIndex];
  if (block === undefined) {
    throw new Error(`Okänt block: ${String(a.blockIndex)}`);
  }
  return block;
}

function startNextOrSummary(content: Content, a: ActiveSession, now: number): ActiveSession {
  const session: Session = findSession(content, a.sessionId);
  const nextIndex: number = a.blockIndex + 1;
  const next: Block | undefined = session.blocks[nextIndex];
  if (next === undefined) {
    return { ...a, stage: 'summary', blockState: null };
  }
  return { ...a, stage: 'block', blockIndex: nextIndex, blockState: startBlock(next, now) };
}

export function sessionFingerprint(session: Session): string {
  const text: string = JSON.stringify(session);
  let hash: number = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `${hash.toString(16).padStart(8, '0')}-${String(text.length)}`;
}

export function beginSession(content: Content, settings: Settings, sessionId: string, logId: string, now: number): ActiveSession {
  const session: Session = findSession(content, sessionId);
  const levels: Record<string, number> = {};
  for (const block of session.blocks) {
    if (block.kind === 'warmup' || block.kind === 'strength') continue;
    for (const item of block.items) {
      levels[item.chainId] = settings.levels[item.chainId] ?? 0;
    }
  }
  return {
    logId,
    sessionId,
    manual: content.program.sessionIds[settings.pointer] !== sessionId,
    startedAt: now,
    stage: 'prep',
    blockIndex: 0,
    blockState: null,
    levels,
    blocks: [],
    fingerprint: sessionFingerprint(session),
  };
}

export function setLevel(a: ActiveSession, chainId: string, level: number): ActiveSession {
  if (a.stage !== 'prep') return a;
  return { ...a, levels: { ...a.levels, [chainId]: level } };
}

export function startBlocks(content: Content, a: ActiveSession, now: number): ActiveSession {
  if (a.stage !== 'prep') return a;
  const first: Block | undefined = findSession(content, a.sessionId).blocks[0];
  if (first === undefined) {
    return { ...a, stage: 'summary', blockState: null };
  }
  return { ...a, stage: 'block', blockIndex: 0, blockState: startBlock(first, now) };
}

export function dispatch(content: Content, a: ActiveSession, event: BlockEvent, now: number): ActiveSession {
  if (a.stage !== 'block' || a.blockState === null) return a;
  const block: Block = blockAt(content, a);
  const blockState: BlockState = advance(block, a.blockState, event, now);
  if (blockState.phase !== 'done') return { ...a, blockState };
  if (block.kind === 'warmup') {
    return startNextOrSummary(content, { ...a, blockState }, now);
  }
  return { ...a, stage: 'log', blockState };
}

export function submitLog(content: Content, a: ActiveSession, input: LogInput, now: number): ActiveSession {
  if (a.stage !== 'log' || a.blockState === null) return a;
  const block: Block = blockAt(content, a);
  const { rounds, extraItems, timeMs, capped, skipped } = resultOf(block, a.blockState);
  const entry: BlockLog = {
    blockIndex: a.blockIndex,
    kind: block.kind,
    feel: input.feel,
    movementIds: movementIdsFor(content, block, a.levels),
  };
  const loggedRounds: number | undefined = input.rounds ?? rounds;
  const loggedExtraItems: number | undefined = input.extraItems ?? extraItems;
  if (loggedRounds !== undefined) entry.rounds = loggedRounds;
  if (loggedExtraItems !== undefined) entry.extraItems = loggedExtraItems;
  if (timeMs !== undefined) entry.timeMs = timeMs;
  if (capped !== undefined) entry.capped = capped;
  if (skipped !== undefined) entry.skipped = skipped;
  if (input.extraReps !== undefined) {
    entry.extraReps = input.extraReps;
    const unit: Unit = extraUnitFor(block, loggedExtraItems ?? 0);
    if (unit !== 'reps') entry.extraUnit = unit;
  }
  if (block.kind === 'strength') {
    entry.targetReps = block.reps;
    entry.targetSets = block.sets;
    entry.calibrate = block.calibrate;
    entry.sets = input.sets ?? [];
  }
  return startNextOrSummary(content, { ...a, blocks: [...a.blocks, entry] }, now);
}

function extraUnitFor(block: Block, itemIndex: number): Unit {
  if (block.kind === 'strength' || block.kind === 'warmup') return 'reps';
  return block.items[itemIndex]?.unit ?? 'reps';
}

function movementIdsFor(content: Content, block: Block, levels: Record<string, number>): string[] {
  if (block.kind === 'strength') return [block.movementId];
  if (block.kind === 'warmup') return [];
  const ids: string[] = block.items.map((item) => movementFor(content, item.chainId, levels[item.chainId] ?? 0).id);
  return ids.filter((id, index) => ids.indexOf(id) === index);
}

export function finish(a: ActiveSession, countsAsDone: boolean, now: number): SessionLog {
  return {
    id: a.logId,
    sessionId: a.sessionId,
    startedAt: a.startedAt,
    endedAt: now,
    finished: a.stage === 'summary',
    countsAsDone,
    manual: a.manual,
    blocks: a.blocks,
  };
}

export function settingsForProgram(program: Program, settings: Settings): Settings {
  const current: boolean = settings.programId === program.id && settings.pointer < program.sessionIds.length;
  return current ? settings : { ...settings, pointer: 0, programId: program.id };
}

export function skipPointer(program: Program, settings: Settings): number {
  const count: number = program.sessionIds.length;
  const current: number = settings.pointer >= 0 && settings.pointer < count ? settings.pointer : 0;
  return current + 1 >= count ? 0 : current + 1;
}

export function nextPointer(program: Program, settings: Settings, log: SessionLog): number {
  return log.countsAsDone && !log.manual ? skipPointer(program, settings) : settings.pointer;
}
