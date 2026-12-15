import { expect, test } from 'vitest';
import { estimateMinutes, FORTIME_SHARE } from '../src/content/estimate';
import { EQ } from '../src/content/program/parts';
import { content } from '../src/content/sessions';
import { nextPointer, settingsForProgram } from '../src/flow/session';
import { DEFAULT_SETTINGS, type BlockLog, type SessionLog, type Settings } from '../src/store/types';
import { suggestedKg } from '../src/ui/display';
import type { Block, Chain, Session, WorkItem } from '../src/content/types';

type Wod = Exclude<Block, { kind: 'warmup' } | { kind: 'strength' }>;
type Strength = Extract<Block, { kind: 'strength' }>;
type Warmup = Extract<Block, { kind: 'warmup' }>;

const MACHINE_CHAINS: string[] = ['row', 'bike'];
const WEEK1_FORBIDDEN_CHAINS: string[] = ['thruster', 'hanging-core', 'box'];
const GENERAL_WARMUP_STARTS: string[] = ['row-erg', 'bike-erg', 'single-under'];
const FINISHER_MAX_MINUTES = 5;

function session(id: string): Session {
  const found: Session | undefined = content.sessions.find((s: Session) => s.id === id);
  if (found === undefined) throw new Error(`Passet ${id} saknas`);
  return found;
}

function wods(s: Session): Wod[] {
  return s.blocks.filter((b: Block): b is Wod => b.kind !== 'warmup' && b.kind !== 'strength');
}

function lifts(s: Session): Strength[] {
  return s.blocks.filter((b: Block): b is Strength => b.kind === 'strength');
}

function wodMinutes(b: Wod): number {
  switch (b.kind) {
    case 'amrap':
    case 'emom':
      return b.minutes;
    case 'fortime':
      return b.capMinutes * FORTIME_SHARE;
    case 'interval':
      return (b.rounds * (b.workSec + b.restSec)) / 60;
  }
}

function chainMovements(chainId: string): string[] {
  return content.chains.find((c: Chain) => c.id === chainId)?.movementIds ?? [];
}

const ids: string[] = [1, 2, 3, 4, 5, 6, 7, 8].flatMap((w: number) => [1, 2, 3].map((n: number) => `v${String(w)}p${String(n)}`));

test('programmet har 24 pass, tre per vecka, unika och i ordning', () => {
  expect(content.program.id).toBe('nyborjare-8v');
  expect(content.program.sessionIds).toEqual(ids);
  expect(content.sessions.map((s: Session) => s.id)).toEqual(ids);
  for (const s of content.sessions) expect(s.id).toBe(`v${String(s.week)}p${String(s.number)}`);
});

test('exempelpassen s1–s3 finns inte kvar', () => {
  for (const id of ['s1', 's2', 's3']) expect(content.sessions.map((s: Session) => s.id)).not.toContain(id);
});

test('varje pass beräknas till 45–60 min och planerad tid ligger inom 2 min från beräkningen', () => {
  const off: string[] = content.sessions
    .map((s: Session) => ({ s, estimate: estimateMinutes(s) }))
    .filter(({ s, estimate }) => estimate < 45 || estimate > 60 || Math.abs(s.plannedMinutes - estimate) > 2)
    .map(({ s, estimate }) => `${s.id}: planerat ${String(s.plannedMinutes)}, beräknat ${estimate.toFixed(1)}`);
  expect(off).toEqual([]);
});

interface FrameLift { movementId: string; calibrate: boolean; sets?: number }

const cal = (movementId: string): FrameLift => ({ movementId, calibrate: true, sets: 5 });
const lift = (movementId: string, sets?: number): FrameLift =>
  sets === undefined ? { movementId, calibrate: false } : { movementId, calibrate: false, sets };

const FRAME: Record<string, FrameLift[]> = {
  v1p1: [cal('back-squat'), cal('strict-press')],
  v1p2: [cal('deadlift'), cal('barbell-row')],
  v1p3: [lift('back-squat', 3)],
  v2p1: [lift('back-squat', 3)],
  v2p2: [lift('strict-press', 3), lift('barbell-row', 3)],
  v2p3: [lift('deadlift', 3)],
  v3p1: [lift('back-squat', 4)],
  v3p2: [lift('strict-press', 4), lift('barbell-row', 4)],
  v3p3: [lift('deadlift', 3)],
  v4p1: [lift('back-squat', 4)],
  v4p2: [lift('strict-press', 4), lift('barbell-row', 4)],
  v4p3: [lift('deadlift', 3)],
  v5p1: [lift('back-squat', 5)],
  v5p2: [cal('push-press'), lift('barbell-row')],
  v5p3: [lift('deadlift')],
  v6p1: [lift('back-squat', 5)],
  v6p2: [lift('push-press'), lift('barbell-row')],
  v6p3: [cal('front-squat')],
  v7p1: [lift('back-squat', 5)],
  v7p2: [lift('push-press'), lift('barbell-row')],
  v7p3: [lift('deadlift')],
  v8p1: [lift('back-squat', 5)],
  v8p2: [lift('push-press'), lift('barbell-row')],
  v8p3: [lift('front-squat')],
};

test('styrkan följer den godkända ramen, alltid set om fem', () => {
  for (const id of ids) {
    const actual: Strength[] = lifts(session(id));
    const frame: FrameLift[] = FRAME[id] ?? [];
    expect(actual.map((b: Strength) => [b.movementId, b.calibrate]), id).toEqual(frame.map((f: FrameLift) => [f.movementId, f.calibrate]));
    actual.forEach((b: Strength, i: number) => {
      expect(b.reps, id).toBe(5);
      const sets: number | undefined = frame[i]?.sets;
      if (sets !== undefined) expect(b.sets, id).toBe(sets);
    });
  }
});

const WOD_RANGE: Record<number, [number, number]> = { 1: [8, 10], 2: [8, 10], 3: [10, 12], 4: [10, 12], 5: [12, 12], 6: [12, 12], 7: [12, 15], 8: [12, 15] };

test('wod-längden följer ramen, med kort avslutning från vecka 5', () => {
  for (const s of content.sessions) {
    const blocks: Wod[] = wods(s);
    const [min, max] = WOD_RANGE[s.week] ?? [0, 0];
    expect(blocks.length, s.id).toBe(s.week >= 5 ? 2 : 1);
    const main: Wod = blocks[0]!;
    if (s.id !== 'v8p3') {
      expect(wodMinutes(main), s.id).toBeGreaterThanOrEqual(min);
      expect(wodMinutes(main), s.id).toBeLessThanOrEqual(max);
    }
    const finisher: Wod | undefined = blocks[1];
    if (finisher !== undefined) expect(wodMinutes(finisher), s.id).toBeLessThanOrEqual(FINISHER_MAX_MINUTES);
  }
});

test('sista passet upprepar exakt WOD:en från vecka 1 pass 3, med jämförbart resultat', () => {
  const first: Wod = wods(session('v1p3'))[0]!;
  expect(wods(session('v8p3'))[0]).toEqual(first);
  expect(['amrap', 'fortime']).toContain(first.kind);
});

test('ingen WOD upprepas utom jämförelsepasset', () => {
  const seen: Map<string, string> = new Map();
  const repeats: string[] = [];
  for (const s of content.sessions) {
    wods(s).forEach((b: Wod, i: number) => {
      const key: string = JSON.stringify(b);
      const earlier: string | undefined = seen.get(key);
      if (earlier !== undefined && !(earlier === 'v1p3#0' && `${s.id}#${String(i)}` === 'v8p3#0')) repeats.push(`${s.id} = ${earlier}`);
      seen.set(key, `${s.id}#${String(i)}`);
    });
  }
  expect(repeats).toEqual([]);
});

test('högst en maskin per WOD', () => {
  for (const s of content.sessions) {
    for (const b of wods(s)) {
      const machines: number = b.items.filter((item: WorkItem) => MACHINE_CHAINS.includes(item.chainId)).length;
      expect(machines, s.id).toBeLessThanOrEqual(1);
    }
  }
});

const ROW_SEC_PER_M: number = 140 / 500;
const ROW_CHANGE_SEC = 10;
const BIKE_SEC_PER_KCAL = 5.6;
const STATION_CHANGE_SEC = 5;
const SEC_PER_REP: Record<string, number> = {
  squat: 2,
  'goblet-squat': 3,
  pull: 3,
  burpee: 5,
  'push-up': 2.5,
  'kb-hinge': 2.5,
  thruster: 3,
  box: 3,
  lunge: 3,
  rope: 1,
  'hanging-core': 3,
  'wall-ball': 3.5,
  'sit-up': 2.5,
  plank: 1,
  'good-morning': 2.5,
};
const EMOM_MAX_WORK_SEC = 45;
const FORTIME_MAX_CAP_SHARE = 0.85;

function beginnerSeconds(item: WorkItem): number {
  const count: number = item.reps ?? 0;
  if (item.chainId === 'row') return count * ROW_SEC_PER_M + ROW_CHANGE_SEC;
  if (item.chainId === 'bike') return count * BIKE_SEC_PER_KCAL + STATION_CHANGE_SEC;
  const perRep: number | undefined = SEC_PER_REP[item.chainId];
  if (perRep === undefined) throw new Error(`Tempo saknas för ${item.chainId}`);
  return count * perRep + STATION_CHANGE_SEC;
}

test('varje EMOM-station hinns på högst 45 s i nybörjartempo, maskinbyte inräknat', () => {
  const slow: string[] = [];
  for (const s of content.sessions) {
    for (const b of wods(s)) {
      if (b.kind !== 'emom') continue;
      for (const item of b.items) {
        const sec: number = beginnerSeconds(item);
        if (sec > EMOM_MAX_WORK_SEC) slow.push(`${s.id} ${item.chainId} ${String(item.reps)}: ${sec.toFixed(0)} s`);
      }
    }
  }
  expect(slow).toEqual([]);
});

test('varje WOD på tid hinns i nybörjartempo med minst 15 % marginal till maxtiden', () => {
  const tight: string[] = [];
  for (const s of content.sessions) {
    for (const b of wods(s)) {
      if (b.kind !== 'fortime') continue;
      const minutes: number = (b.rounds * b.items.reduce((sum: number, item: WorkItem) => sum + beginnerSeconds(item), 0)) / 60;
      if (minutes > b.capMinutes * FORTIME_MAX_CAP_SHARE) tight.push(`${s.id}: ${minutes.toFixed(1)} av ${String(b.capMinutes)} min`);
    }
  }
  expect(tight).toEqual([]);
});

const LEG_LOADING_CHAINS: string[] = ['thruster', 'box', 'lunge', 'wall-ball', 'goblet-squat'];

function nextSession(s: Session): Session | undefined {
  return content.sessions[content.sessions.indexOf(s) + 1];
}

test('passet före back squat har inga benkrävande WOD-rörelser', () => {
  for (const s of content.sessions) {
    const next: Session | undefined = nextSession(s);
    if (next === undefined || !lifts(next).some((b: Strength) => b.movementId === 'back-squat')) continue;
    for (const b of wods(s)) for (const item of b.items) expect(LEG_LOADING_CHAINS, `${s.id} före ${next.id}`).not.toContain(item.chainId);
  }
});

test('passet före tung rodd blandar inte drag och hängande mage i samma WOD', () => {
  for (const s of content.sessions) {
    const next: Session | undefined = nextSession(s);
    if (next === undefined || !lifts(next).some((b: Strength) => b.movementId === 'barbell-row')) continue;
    for (const b of wods(s)) {
      const chainIds: string[] = b.items.map((item: WorkItem) => item.chainId);
      expect(chainIds.includes('pull') && chainIds.includes('hanging-core'), `${s.id} före ${next.id}`).toBe(false);
    }
  }
});

test('vecka 1 har inga thrusters, ingen hängande mage och inget lådarbete', () => {
  for (const s of content.sessions.filter((x: Session) => x.week === 1)) {
    const forbidden: string[] = WEEK1_FORBIDDEN_CHAINS.flatMap(chainMovements);
    for (const b of wods(s)) for (const item of b.items) expect(WEEK1_FORBIDDEN_CHAINS, s.id).not.toContain(item.chainId);
    for (const b of s.blocks) {
      if (b.kind === 'warmup') for (const item of b.items) expect(forbidden, s.id).not.toContain(item.movementId);
    }
  }
});

test('passet börjar med allmän uppvärmning på 5–7 övningar som startar lugnt på maskin eller hopprep', () => {
  for (const s of content.sessions) {
    const first: Block = s.blocks[0]!;
    expect(first.kind, s.id).toBe('warmup');
    const items: Warmup['items'] = (first as Warmup).items;
    expect(items.length, s.id).toBeGreaterThanOrEqual(5);
    expect(items.length, s.id).toBeLessThanOrEqual(7);
    expect(GENERAL_WARMUP_STARTS, s.id).toContain(items[0]!.movementId);
  }
});

test('varje lyft utan startmätning har en egen stege på 3–4 set direkt före, startmätningen har ingen', () => {
  for (const s of content.sessions) {
    s.blocks.forEach((b: Block, i: number) => {
      if (b.kind !== 'strength') return;
      const before: Block | undefined = s.blocks[i - 1];
      const isRamp: boolean =
        before?.kind === 'warmup' && before.items.every((item: { movementId: string }) => item.movementId === b.movementId);
      expect(isRamp, `${s.id} ${b.movementId}`).toBe(!b.calibrate);
      if (isRamp && before?.kind === 'warmup') {
        expect(before.items.length, s.id).toBeGreaterThanOrEqual(3);
        expect(before.items.length, s.id).toBeLessThanOrEqual(4);
      }
    });
  }
});

const NEEDS: Record<string, string[]> = {
  'air-squat': [],
  'good-morning': [],
  'reverse-lunge': [],
  'walking-lunge': [],
  plank: [],
  'sit-up': [],
  'push-up': [],
  'burpee-step': [],
  burpee: [],
  'back-squat': [EQ.bar, EQ.rack],
  'front-squat': [EQ.bar, EQ.rack],
  'strict-press': [EQ.bar, EQ.rack],
  'push-press': [EQ.bar, EQ.rack],
  deadlift: [EQ.bar],
  'barbell-row': [EQ.bar],
  thruster: [EQ.bar],
  'db-thruster': [EQ.dumbbells],
  'goblet-squat': [EQ.kettlebell],
  'kb-deadlift': [EQ.kettlebell],
  'kb-swing': [EQ.kettlebell],
  'wall-ball': [EQ.wallBall],
  'step-up': [EQ.box],
  'box-jump': [EQ.box],
  'push-up-box': [EQ.box],
  'single-under': [EQ.rope],
  'double-under': [EQ.rope],
  'row-erg': [EQ.rower],
  'bike-erg': [EQ.bike],
  'ring-row-high': [EQ.rings],
  'ring-row': [EQ.rings],
  'banded-pull-up': [EQ.band, EQ.pullUpBar],
  'strict-pull-up': [EQ.pullUpBar],
  'hanging-knee-raise': [EQ.pullUpBar],
  'toes-to-bar': [EQ.pullUpBar],
};

function usedMovements(s: Session): string[] {
  return s.blocks.flatMap((b: Block): string[] => {
    if (b.kind === 'warmup') return b.items.map((item: { movementId: string }) => item.movementId);
    if (b.kind === 'strength') return [b.movementId];
    return b.items.flatMap((item: WorkItem) => chainMovements(item.chainId));
  });
}

test('varje rörelse som används har en rad i utrustningstabellen', () => {
  const missing: string[] = content.sessions.flatMap(usedMovements).filter((id: string) => NEEDS[id] === undefined);
  expect([...new Set(missing)]).toEqual([]);
});

test('utrustningen täcker alla nivåer i passets kedjor och inget annat', () => {
  for (const s of content.sessions) {
    const needed: Set<string> = new Set(usedMovements(s).flatMap((id: string) => NEEDS[id] ?? []));
    expect([...s.equipment].sort(), s.id).toEqual([...needed].sort());
  }
});

test('inga kilon skrivs i passen', () => expect(JSON.stringify(content.sessions)).not.toMatch(/\d\s*kg/i));

test('tekniktips och skalning får plats på skärmen', () => {
  for (const m of content.movements) {
    expect(m.cue.length, `${m.id} cue`).toBeLessThanOrEqual(49);
    expect(m.scalingNote.length, `${m.id} skalning`).toBeLessThanOrEqual(95);
  }
});

test('när programmet börjar om efter pass 24 sänks ingen vikt av startmätningen', () => {
  let settings: Settings = settingsForProgram(content.program, DEFAULT_SETTINGS);
  const logs: SessionLog[] = [];
  const latest: Map<string, number> = new Map();
  for (let i = 0; i < 48; i += 1) {
    const sessionId: string = content.program.sessionIds[settings.pointer]!;
    const s: Session = content.sessions.find((x: Session) => x.id === sessionId)!;
    const blocks: BlockLog[] = [];
    s.blocks.forEach((b: Block, blockIndex: number) => {
      if (b.kind !== 'strength') return;
      const weightKg: number = suggestedKg(content, b, logs) ?? 60;
      if (i >= 24) expect(weightKg, `${s.id} ${b.movementId}`).toBeGreaterThanOrEqual(latest.get(b.movementId)!);
      latest.set(b.movementId, weightKg);
      blocks.push({
        blockIndex, kind: 'strength', feel: 'ok', movementIds: [b.movementId], calibrate: b.calibrate,
        targetReps: b.reps, targetSets: b.sets, sets: Array.from({ length: b.sets }, () => ({ weightKg, reps: b.reps })),
      });
    });
    const log: SessionLog = { id: String(i), sessionId, startedAt: i, endedAt: i + 1, finished: true, countsAsDone: true, manual: false, blocks };
    logs.push(log);
    settings = { ...settings, pointer: nextPointer(content.program, settings, log) };
  }
  expect(settings.pointer).toBe(0);
});
