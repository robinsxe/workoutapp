import { describe, expect, test } from 'vitest';
import { content as sample } from './fixtures/sample';
import type { Content, Program, Session } from '../src/content/types';
import { viewBlock } from '../src/engine/block';
import {
  beginSession,
  dispatch,
  finish,
  nextPointer,
  sessionFingerprint,
  setLevel,
  settingsForProgram,
  skipPointer,
  startBlocks,
  submitLog,
  type ActiveSession,
} from '../src/flow/session';
import type { Settings } from '../src/store/types';

const full: Session = {
  id: 'full',
  week: 1,
  number: 1,
  plannedMinutes: 30,
  equipment: [],
  blocks: [
    { kind: 'warmup', items: [{ movementId: 'ring-row', text: 'x' }] },
    { kind: 'strength', movementId: 'ring-row', sets: 1, reps: 5, restSec: 60, calibrate: true },
    {
      kind: 'amrap',
      minutes: 1,
      items: [
        { chainId: 'pull', reps: 5 },
        { chainId: 'pull', reps: 5 },
      ],
    },
  ],
};
const reload: Session = {
  id: 'reload',
  week: 1,
  number: 2,
  plannedMinutes: 10,
  equipment: [],
  blocks: [
    {
      kind: 'amrap',
      minutes: 10,
      items: [
        { chainId: 'pull', reps: 5 },
        { chainId: 'pull', reps: 5 },
      ],
    },
  ],
};
const warmupLast: Session = {
  id: 'warmup-last',
  week: 1,
  number: 3,
  plannedMinutes: 10,
  equipment: [],
  blocks: [
    { kind: 'strength', movementId: 'ring-row', sets: 1, reps: 5, restSec: 60, calibrate: false },
    { kind: 'warmup', items: [{ movementId: 'ring-row', text: 'x' }] },
  ],
};
const forTime: Session = {
  id: 'for-time',
  week: 1,
  number: 4,
  plannedMinutes: 10,
  equipment: [],
  blocks: [{ kind: 'fortime', rounds: 3, capMinutes: 5, items: [{ chainId: 'pull', reps: 5 }] }],
};
const meters: Session = {
  id: 'meters',
  week: 1,
  number: 5,
  plannedMinutes: 10,
  equipment: [],
  blocks: [
    {
      kind: 'amrap',
      minutes: 10,
      items: [
        { chainId: 'pull', reps: 5 },
        { chainId: 'squat', reps: 200, unit: 'm' },
      ],
    },
  ],
};
const program: Program = { id: 'p', sessionIds: ['full', 'reload', 'warmup-last'] };
const content: Content = { ...sample, sessions: [full, reload, warmupLast, forTime, meters], program };
const settings: Settings = { pointer: 0, levels: { pull: 1, unused: 3 }, lastExportAt: null };

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

function roundTrip(a: ActiveSession): ActiveSession {
  return JSON.parse(JSON.stringify(a)) as ActiveSession;
}

function playFull(levels?: Record<string, number>): ActiveSession {
  let a: ActiveSession = beginSession(content, settings, 'full', 'log-1', 0);
  if (levels !== undefined) a = setLevel(a, 'pull', levels['pull'] ?? 0);
  a = startBlocks(content, a, 0);
  a = dispatch(content, a, { type: 'tap' }, 1000);
  a = dispatch(content, a, { type: 'tap' }, 2000);
  a = submitLog(content, a, { feel: 'ok', sets: [{ weightKg: 20, reps: 5 }] }, 3000);
  a = dispatch(content, a, { type: 'skip' }, 5000);
  return submitLog(content, a, { feel: 'hard', extraReps: 2 }, 6000);
}

describe('beginSession', () => {
  test('startar i prep, manuellt när passet inte är pekarens, nivåer begränsade till passets kedjor', () => {
    const a: ActiveSession = beginSession(content, settings, 'reload', 'log-1', 5);
    expect(a).toEqual({
      logId: 'log-1',
      sessionId: 'reload',
      manual: true,
      startedAt: 5,
      stage: 'prep',
      blockIndex: 0,
      blockState: null,
      levels: { pull: 1 },
      blocks: [],
      fingerprint: sessionFingerprint(reload),
    });
    expect(beginSession(content, settings, 'full', 'x', 0).manual).toBe(false);
  });

  test('saknade kedjor får nivå 0', () => {
    const a: ActiveSession = beginSession(content, { ...settings, levels: {} }, 'full', 'x', 0);
    expect(a.levels).toEqual({ pull: 0 });
  });

  test('okänt pass kastar fel', () => {
    expect(() => beginSession(content, settings, 'finns-inte', 'x', 0)).toThrow(Error);
  });
});

describe('passets gång', () => {
  test('helt pass: prep → block/log per block → summary, och loggen innehåller ett BlockLog per icke-uppvärmningsblock', () => {
    let a: ActiveSession = beginSession(content, settings, 'full', 'log-1', 0);
    expect(a.stage).toBe('prep');
    a = startBlocks(content, a, 0);
    expect(a.stage).toBe('block');
    expect(a.blockIndex).toBe(0);
    a = dispatch(content, a, { type: 'tap' }, 1000);
    expect(a.stage).toBe('block');
    expect(a.blockIndex).toBe(1);
    expect(a.blockState?.startedAt).toBe(1000);
    a = dispatch(content, a, { type: 'tap' }, 2000);
    expect(a.stage).toBe('log');
    expect(a.blockState).not.toBeNull();
    a = submitLog(content, a, { feel: 'ok', sets: [{ weightKg: 20, reps: 5 }] }, 3000);
    expect(a.stage).toBe('block');
    expect(a.blockIndex).toBe(2);
    expect(a.blockState?.startedAt).toBe(3000);
    a = dispatch(content, a, { type: 'skip' }, 5000);
    expect(a.stage).toBe('log');
    a = submitLog(content, a, { feel: 'hard', extraReps: 2 }, 6000);
    expect(a.stage).toBe('summary');
    expect(a.blockState).toBeNull();
    expect(a.blocks.map((b) => b.kind)).toEqual(['strength', 'amrap']);
    expect(a.blocks.map((b) => b.blockIndex)).toEqual([1, 2]);
    expect(a.blocks[1]).toMatchObject({ feel: 'hard', extraReps: 2, rounds: 0, extraItems: 0 });
  });

  test('warmup som sista block går till summary', () => {
    let a: ActiveSession = startBlocks(content, beginSession(content, settings, 'warmup-last', 'l', 0), 0);
    a = dispatch(content, a, { type: 'tap' }, 1000);
    a = dispatch(content, a, { type: 'tap' }, 2000);
    expect(a.stage).toBe('log');
    a = submitLog(content, a, { feel: 'ok' }, 3000);
    expect(a.stage).toBe('block');
    a = dispatch(content, a, { type: 'tap' }, 4000);
    expect(a.stage).toBe('summary');
    expect(a.blockState).toBeNull();
    expect(a.blocks).toHaveLength(1);
  });

  test('styrkeloggen får targetReps, calibrate, sets och movementId från blocket', () => {
    const strength = playFull().blocks[0];
    expect(strength).toMatchObject({
      kind: 'strength',
      targetReps: 5,
      targetSets: 1,
      calibrate: true,
      sets: [{ weightKg: 20, reps: 5 }],
      movementIds: ['ring-row'],
      feel: 'ok',
    });
    expect(strength).not.toHaveProperty('setsDone');
  });

  test('AMRAP: rättade varv och rörelser ersätter motorns värden', () => {
    let a: ActiveSession = startBlocks(content, beginSession(content, settings, 'reload', 'l', 0), 0);
    a = dispatch(content, a, { type: 'tick' }, 10_000);
    a = dispatch(content, a, { type: 'tap' }, 20_000);
    a = dispatch(content, a, { type: 'skip' }, 30_000);
    const corrected: ActiveSession = submitLog(content, a, { feel: 'ok', rounds: 4, extraItems: 0 }, 31_000);
    expect(corrected.blocks[0]).toMatchObject({ rounds: 4, extraItems: 0 });
    const engine: ActiveSession = submitLog(content, a, { feel: 'ok' }, 31_000);
    expect(engine.blocks[0]).toMatchObject({ rounds: 0, extraItems: 1 });
  });

  test('AMRAP: extraReps får enheten från rörelsen som pågick, reps lagras som förut', () => {
    let a: ActiveSession = startBlocks(content, beginSession(content, settings, 'meters', 'l', 0), 0);
    a = dispatch(content, a, { type: 'tick' }, 10_000);
    a = dispatch(content, a, { type: 'skip' }, 30_000);
    const inMeters: ActiveSession = submitLog(content, a, { feel: 'ok', rounds: 2, extraItems: 1, extraReps: 120 }, 31_000);
    expect(inMeters.blocks[0]).toMatchObject({ rounds: 2, extraItems: 1, extraReps: 120, extraUnit: 'm' });
    const inReps: ActiveSession = submitLog(content, a, { feel: 'ok', rounds: 2, extraItems: 0, extraReps: 3 }, 31_000);
    expect(inReps.blocks[0]).not.toHaveProperty('extraUnit');
    const none: ActiveSession = submitLog(content, a, { feel: 'ok', rounds: 2, extraItems: 1 }, 31_000);
    expect(none.blocks[0]).not.toHaveProperty('extraUnit');
  });

  test('fortime som hoppas över före sista varvet loggas som avbrutet', () => {
    let a: ActiveSession = startBlocks(content, beginSession(content, settings, 'for-time', 'l', 0), 0);
    a = dispatch(content, a, { type: 'tap' }, 20_000);
    a = dispatch(content, a, { type: 'skip' }, 30_000);
    a = submitLog(content, a, { feel: 'ok' }, 31_000);
    expect(a.blocks[0]).toMatchObject({ kind: 'fortime', rounds: 1, capped: false, skipped: true });
  });

  test('styrkelogg utan sets lagrar tom lista', () => {
    let a: ActiveSession = startBlocks(content, beginSession(content, settings, 'warmup-last', 'l', 0), 0);
    a = dispatch(content, a, { type: 'tap' }, 1000);
    a = submitLog(content, a, { feel: 'easy' }, 2000);
    expect(a.blocks[0]?.sets).toEqual([]);
  });

  test('WOD-loggen får rörelserna för vald nivå', () => {
    const a: ActiveSession = playFull({ pull: 0 });
    expect(a.blocks[1]?.movementIds).toEqual(['ring-row-high']);
    expect(playFull().blocks[1]?.movementIds).toEqual(['ring-row']);
  });

  test('omladdning: JSON.parse(JSON.stringify(active)) mitt i en AMRAP fortsätter med rätt klocka', () => {
    let a: ActiveSession = startBlocks(content, beginSession(content, settings, 'reload', 'l', 0), 0);
    a = dispatch(content, a, { type: 'tap' }, 20_000);
    a = roundTrip(a);
    a = dispatch(content, a, { type: 'tick' }, 300_000);
    const block = reload.blocks[0];
    if (block === undefined || a.blockState === null) throw new Error('saknas');
    const view = viewBlock(block, a.blockState, 300_000);
    expect(view.clockMs).toBe(310_000);
    expect(view.itemIndex).toBe(1);
  });

  test('avbrutet i förtid: finished false, loggade block finns kvar', () => {
    let a: ActiveSession = startBlocks(content, beginSession(content, settings, 'full', 'log-1', 0), 0);
    a = dispatch(content, a, { type: 'tap' }, 1000);
    a = dispatch(content, a, { type: 'tap' }, 2000);
    a = submitLog(content, a, { feel: 'ok' }, 3000);
    const log = finish(a, false, 4000);
    expect(log).toEqual({
      id: 'log-1',
      sessionId: 'full',
      startedAt: 0,
      endedAt: 4000,
      finished: false,
      countsAsDone: false,
      manual: false,
      blocks: a.blocks,
    });
    expect(log.blocks).toHaveLength(1);
  });

  test('finish i summary ger finished true', () => {
    const log = finish(playFull(), true, 7000);
    expect(log.finished).toBe(true);
    expect(log.countsAsDone).toBe(true);
    expect(log.blocks).toHaveLength(2);
  });
});

describe('sessionFingerprint', () => {
  test('samma innehåll ger samma sträng, ändrat innehåll en annan', () => {
    expect(sessionFingerprint(structuredClone(full))).toBe(sessionFingerprint(full));
    expect(sessionFingerprint(reload)).not.toBe(sessionFingerprint(full));
    const fewer: Session = { ...full, blocks: full.blocks.slice(0, 2) };
    expect(sessionFingerprint(fewer)).not.toBe(sessionFingerprint(full));
    const heavier: Session = {
      ...full,
      blocks: full.blocks.map((b) => (b.kind === 'strength' ? { ...b, reps: 6 } : b)),
    };
    expect(sessionFingerprint(heavier)).not.toBe(sessionFingerprint(full));
  });

  test('fingeravtrycket följer med genom passet och överlever JSON', () => {
    const a: ActiveSession = playFull();
    expect(a.fingerprint).toBe(sessionFingerprint(full));
    expect(roundTrip(a).fingerprint).toBe(a.fingerprint);
  });
});

describe('setLevel', () => {
  test('påverkar bara dagens pass, inte settings', () => {
    const frozen: Settings = deepFreeze({ pointer: 0, levels: { pull: 1 }, lastExportAt: null });
    const a: ActiveSession = beginSession(content, frozen, 'full', 'l', 0);
    const b: ActiveSession = setLevel(a, 'pull', 0);
    expect(b.levels).toEqual({ pull: 0 });
    expect(a.levels).toEqual({ pull: 1 });
    expect(frozen.levels).toEqual({ pull: 1 });
  });
});

describe('fel stadium returnerar samma objekt', () => {
  const prep: ActiveSession = beginSession(content, settings, 'full', 'l', 0);
  const running: ActiveSession = startBlocks(content, prep, 0);

  test('dispatch i prep', () => {
    expect(dispatch(content, prep, { type: 'tap' }, 1)).toBe(prep);
  });
  test('setLevel i block', () => {
    expect(setLevel(running, 'pull', 0)).toBe(running);
  });
  test('startBlocks i block', () => {
    expect(startBlocks(content, running, 5)).toBe(running);
  });
  test('submitLog i prep och block', () => {
    expect(submitLog(content, prep, { feel: 'ok' }, 1)).toBe(prep);
    expect(submitLog(content, running, { feel: 'ok' }, 1)).toBe(running);
  });
  test('dispatch i summary', () => {
    const done: ActiveSession = playFull();
    expect(dispatch(content, done, { type: 'tap' }, 9000)).toBe(done);
  });
});

describe('rena funktioner', () => {
  test('argument muteras inte och resultatet överlever JSON', () => {
    const frozenContent: Content = deepFreeze(structuredClone(content));
    const frozenSettings: Settings = deepFreeze(structuredClone(settings));
    let a: ActiveSession = deepFreeze(beginSession(frozenContent, frozenSettings, 'full', 'l', 0));
    a = deepFreeze(setLevel(a, 'pull', 0));
    a = deepFreeze(startBlocks(frozenContent, a, 0));
    a = deepFreeze(dispatch(frozenContent, a, { type: 'tap' }, 1000));
    a = deepFreeze(dispatch(frozenContent, a, { type: 'tap' }, 2000));
    a = deepFreeze(submitLog(frozenContent, a, { feel: 'ok', sets: deepFreeze([{ weightKg: 1, reps: 1 }]) }, 3000));
    a = deepFreeze(dispatch(frozenContent, a, { type: 'skip' }, 5000));
    a = deepFreeze(submitLog(frozenContent, a, { feel: 'ok' }, 6000));
    const log = finish(a, true, 7000);
    expect(roundTrip(a)).toEqual(a);
    expect(log.blocks).toHaveLength(2);
  });
});

describe('pekare', () => {
  const base = { id: 'x', sessionId: 'full', startedAt: 0, endedAt: 1, finished: true, blocks: [] };
  const done = { ...base, countsAsDone: true, manual: false };

  test('nextPointer: klart och inte manuellt → +1', () => {
    expect(nextPointer(program, { ...settings, pointer: 1 }, done)).toBe(2);
  });
  test('nextPointer: sista passet → 0', () => {
    expect(nextPointer(program, { ...settings, pointer: 2 }, done)).toBe(0);
  });
  test('nextPointer: manuellt → oförändrad', () => {
    expect(nextPointer(program, { ...settings, pointer: 1 }, { ...done, manual: true })).toBe(1);
  });
  test('nextPointer: räknas inte → oförändrad', () => {
    expect(nextPointer(program, { ...settings, pointer: 1 }, { ...done, countsAsDone: false })).toBe(1);
  });
  test('settingsForProgram: platsen i ett annat program börjar om, nivåer och exporttid behålls', () => {
    const old: Settings = { pointer: 2, levels: { pull: 1 }, lastExportAt: 7 };
    const fresh: Settings = { pointer: 0, levels: { pull: 1 }, lastExportAt: 7, programId: 'p' };
    expect(settingsForProgram(program, old)).toEqual(fresh);
    expect(settingsForProgram(program, { ...old, programId: 'annat' })).toEqual(fresh);
    const same: Settings = { ...old, programId: 'p' };
    expect(settingsForProgram(program, same)).toBe(same);
    expect(settingsForProgram(program, { ...same, pointer: program.sessionIds.length })).toEqual(fresh);
  });
  test('skipPointer: +1, omslag och ogiltig pekare behandlas som 0', () => {
    expect(skipPointer(program, { ...settings, pointer: 0 })).toBe(1);
    expect(skipPointer(program, { ...settings, pointer: 2 })).toBe(0);
    expect(skipPointer(program, { ...settings, pointer: 99 })).toBe(1);
    expect(skipPointer(program, { ...settings, pointer: -3 })).toBe(1);
  });
});
