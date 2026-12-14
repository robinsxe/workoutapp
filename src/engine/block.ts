import type { Block } from '../content/types';

export const COUNTDOWN_MS = 10_000;
export const TAP_GUARD_MS = 400;
const WARNING_MS = 10_000;
const MINUTE_MS = 60_000;

export type Phase = 'countdown' | 'work' | 'rest' | 'done';

export interface BlockState {
  phase: Phase;
  startedAt: number;
  phaseStartedAt: number;
  pausedAt: number | null;
  pausedMs: number;
  lastTapAt: number | null;
  itemIndex: number;
  round: number;
  setIndex: number;
  finishedAt: number | null;
  capped: boolean;
}

export type BlockEvent =
  | { type: 'tap' }
  | { type: 'tick' }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'skip' };

export interface BlockView {
  phase: Phase;
  clockMs: number;
  clockDirection: 'up' | 'down';
  itemIndex: number;
  round: number;
  setIndex: number;
  warning: boolean;
}

export interface BlockResult {
  rounds?: number;
  extraItems?: number;
  timeMs?: number;
  capped?: boolean;
  skipped?: boolean;
  setsDone?: number;
}

function isTimed(block: Block): boolean {
  return block.kind === 'amrap' || block.kind === 'fortime' || block.kind === 'emom' || block.kind === 'interval';
}

function workDurationMs(block: Block): number {
  switch (block.kind) {
    case 'amrap':
    case 'emom':
      return block.minutes * MINUTE_MS;
    case 'fortime':
      return block.capMinutes * MINUTE_MS;
    case 'interval':
      return block.rounds * (block.workSec + block.restSec) * 1000;
    default:
      return 0;
  }
}

export function startBlock(block: Block, now: number): BlockState {
  return {
    phase: isTimed(block) ? 'countdown' : 'work',
    startedAt: now,
    phaseStartedAt: now,
    pausedAt: null,
    pausedMs: 0,
    lastTapAt: now,
    itemIndex: 0,
    round: 0,
    setIndex: 0,
    finishedAt: null,
    capped: false,
  };
}

function settle(block: Block, state: BlockState, now: number): BlockState {
  if (state.phase === 'done' || state.pausedAt !== null) return state;

  if (block.kind === 'strength') {
    const restMs = block.restSec * 1000;
    if (state.phase === 'rest' && now - state.phaseStartedAt >= restMs) {
      return { ...state, phase: 'work', setIndex: state.setIndex + 1, phaseStartedAt: state.phaseStartedAt + restMs };
    }
    return state;
  }

  if (!isTimed(block)) return state;

  let st: BlockState = state;
  if (st.phase === 'countdown') {
    if (now - st.phaseStartedAt < COUNTDOWN_MS) return st;
    st = { ...st, phase: 'work', phaseStartedAt: st.phaseStartedAt + COUNTDOWN_MS };
  }

  const elapsed: number = now - st.phaseStartedAt;
  const duration: number = workDurationMs(block);
  const finished: boolean = elapsed >= duration;
  const position: number = finished ? duration - 1 : elapsed;

  let derived: BlockState = st;
  if (block.kind === 'emom') {
    const minute: number = Math.floor(position / MINUTE_MS);
    derived = { ...st, round: minute, itemIndex: minute % block.items.length };
  } else if (block.kind === 'interval') {
    const cycleMs: number = (block.workSec + block.restSec) * 1000;
    const round: number = Math.floor(position / cycleMs);
    const phase: Phase = position % cycleMs < block.workSec * 1000 ? 'work' : 'rest';
    derived = { ...st, phase, round, itemIndex: round % block.items.length };
  }
  if (!finished) return derived;
  return { ...derived, phase: 'done', finishedAt: st.phaseStartedAt + duration, capped: block.kind === 'fortime' };
}

function applyTap(block: Block, state: BlockState, now: number): BlockState {
  if (state.pausedAt !== null || state.phase === 'countdown' || state.phase === 'done') return state;
  if (state.lastTapAt !== null && now - state.lastTapAt < TAP_GUARD_MS) return state;
  const tapped: BlockState = { ...state, lastTapAt: now };

  switch (block.kind) {
    case 'amrap':
    case 'fortime': {
      const next: number = tapped.itemIndex + 1;
      if (next < block.items.length) return { ...tapped, itemIndex: next };
      const round: number = tapped.round + 1;
      if (block.kind === 'fortime' && round >= block.rounds) {
        return { ...tapped, itemIndex: 0, round, phase: 'done', finishedAt: now };
      }
      return { ...tapped, itemIndex: 0, round };
    }
    case 'strength': {
      if (tapped.phase === 'work') {
        const round: number = tapped.round + 1;
        if (round >= block.sets) return { ...tapped, round, phase: 'done', finishedAt: now };
        return { ...tapped, round, phase: 'rest', phaseStartedAt: now };
      }
      return { ...tapped, phase: 'work', setIndex: tapped.setIndex + 1, phaseStartedAt: now };
    }
    case 'warmup': {
      const next: number = tapped.itemIndex + 1;
      if (next < block.items.length) return { ...tapped, itemIndex: next };
      return { ...tapped, itemIndex: next, phase: 'done', finishedAt: now };
    }
    default:
      return state;
  }
}

export function advance(block: Block, state: BlockState, event: BlockEvent, now: number): BlockState {
  if (state.phase === 'done') return state;

  if (event.type === 'resume') {
    if (state.pausedAt === null) return state;
    const paused: number = now - state.pausedAt;
    return { ...state, pausedAt: null, pausedMs: state.pausedMs + paused, phaseStartedAt: state.phaseStartedAt + paused };
  }
  if (event.type === 'pause' && state.pausedAt !== null) return state;

  if (event.type === 'skip') {
    let st: BlockState = state;
    if (st.pausedAt !== null) {
      const paused: number = now - st.pausedAt;
      st = { ...st, pausedAt: null, pausedMs: st.pausedMs + paused, phaseStartedAt: st.phaseStartedAt + paused };
    } else {
      st = settle(block, st, now);
      if (st.phase === 'done') return st;
    }
    return { ...st, phase: 'done', finishedAt: now, phaseStartedAt: st.phase === 'countdown' ? now : st.phaseStartedAt };
  }

  const settled: BlockState = settle(block, state, now);
  if (settled.phase === 'done') return settled;

  switch (event.type) {
    case 'tick':
      return settled;
    case 'pause':
      return { ...settled, pausedAt: now };
    case 'tap':
      return applyTap(block, settled, now);
  }
}

function warningFor(remainingMs: number): boolean {
  return remainingMs > 0 && remainingMs <= WARNING_MS;
}

export function viewBlock(block: Block, state: BlockState, now: number): BlockView {
  const s: BlockState = settle(block, state, now);
  const ref: number = s.pausedAt ?? now;
  const elapsed: number = ref - s.phaseStartedAt;
  const base = { phase: s.phase, itemIndex: s.itemIndex, round: s.round, setIndex: s.setIndex };

  const down = (clockMs: number, warn: boolean = true): BlockView => ({
    ...base,
    clockMs,
    clockDirection: 'down',
    warning: warn && warningFor(clockMs),
  });
  const up = (clockMs: number): BlockView => ({ ...base, clockMs, clockDirection: 'up', warning: false });

  if (s.phase === 'countdown') return down(COUNTDOWN_MS - elapsed, false);

  if (s.phase === 'done') {
    const total: number = (s.finishedAt ?? s.phaseStartedAt) - s.phaseStartedAt;
    return block.kind === 'fortime' || block.kind === 'warmup' ? up(total) : down(0);
  }

  switch (block.kind) {
    case 'amrap':
      return down(workDurationMs(block) - elapsed);
    case 'fortime':
    case 'warmup':
      return up(elapsed);
    case 'emom':
      return down(MINUTE_MS - (elapsed % MINUTE_MS));
    case 'interval': {
      const cycleMs: number = (block.workSec + block.restSec) * 1000;
      const within: number = elapsed % cycleMs;
      const workMs: number = block.workSec * 1000;
      const inWork: boolean = within < workMs;
      const phaseMs: number = inWork ? workMs : cycleMs - workMs;
      return down(inWork ? workMs - within : cycleMs - within, phaseMs > WARNING_MS);
    }
    case 'strength':
      return s.phase === 'work' ? up(elapsed) : down(block.restSec * 1000 - elapsed);
  }
}

export function resultOf(block: Block, state: BlockState): BlockResult {
  switch (block.kind) {
    case 'amrap':
      return { rounds: state.round, extraItems: state.itemIndex };
    case 'fortime': {
      const result: BlockResult = {
        timeMs: state.capped ? block.capMinutes * MINUTE_MS : (state.finishedAt ?? state.phaseStartedAt) - state.phaseStartedAt,
        capped: state.capped,
        rounds: state.round,
        extraItems: state.itemIndex,
      };
      if (!state.capped && state.round < block.rounds) result.skipped = true;
      return result;
    }
    case 'strength':
      return { setsDone: state.round };
    default:
      return {};
  }
}
