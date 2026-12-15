import { describe, expect, test } from 'vitest';
import { content } from './fixtures/sample';
import type { Block, Content, Movement, Session } from '../src/content/types';
import type { BlockView } from '../src/engine/block';
import type { BlockLog, SessionLog } from '../src/store/types';
import { sessionFingerprint, type ActiveSession } from '../src/flow/session';
import {
  amrapCounts,
  armPress,
  brokenActiveText,
  checkActive,
  visibleFrom,
  wantsWake,
  blockResultText,
  logBlockLabel,
  logTitle,
  blockTitle,
  buildSets,
  clockCaption,
  currentMovement,
  exportFileName,
  exportReminder,
  formatClock,
  formatKg,
  extraLabel,
  finishedExport,
  forTimeLogText,
  formatLoad,
  levelChains,
  itemLines,
  phaseKey,
  prepLoadRows,
  progressText,
  sessionChanged,
  sessionMovementNames,
  sessionsByWeek,
  strengthTarget,
  suggestedSessionId,
  tapPrompt,
  weightHistory,
  wodKg,
} from '../src/ui/display';

function session(id: string): Session {
  const found: Session | undefined = content.sessions.find((s: Session) => s.id === id);
  if (found === undefined) throw new Error(id);
  return found;
}

function block(id: string, index: number): Block {
  const found: Block | undefined = session(id).blocks[index];
  if (found === undefined) throw new Error(`${id}:${String(index)}`);
  return found;
}

function view(partial: Partial<BlockView>): BlockView {
  return { phase: 'work', clockMs: 0, clockDirection: 'up', itemIndex: 0, round: 0, setIndex: 0, warning: false, ...partial };
}

function log(endedAt: number, blocks: BlockLog[]): SessionLog {
  return { id: `l${String(endedAt)}`, sessionId: 's1', startedAt: endedAt - 1, endedAt, finished: true, countsAsDone: true, manual: false, blocks };
}

test.each([
  [600_000, 'down', '10:00'],
  [462_000, 'down', '07:42'],
  [461_001, 'down', '07:42'],
  [999, 'down', '00:01'],
  [0, 'down', '00:00'],
  [-50, 'down', '00:00'],
  [61_999, 'up', '01:01'],
  [3_725_000, 'up', '62:05'],
] as const)('formatClock(%d, %s) is %s', (ms: number, direction: 'up' | 'down', expected: string) => {
  expect(formatClock(ms, direction)).toBe(expected);
});

test('sessionChanged compares serialised content, not identity', () => {
  const a = { stage: 'block', blockState: { round: 1 } };
  expect(sessionChanged(a, { stage: 'block', blockState: { round: 1 } })).toBe(false);
  expect(sessionChanged(a, { stage: 'block', blockState: { round: 2 } })).toBe(true);
  expect(sessionChanged(null, a)).toBe(true);
});

test('phaseKey lets warning win over the phase', () => {
  expect(phaseKey(view({ phase: 'countdown' }))).toBe('countdown');
  expect(phaseKey(view({ phase: 'work' }))).toBe('work');
  expect(phaseKey(view({ phase: 'rest' }))).toBe('rest');
  expect(phaseKey(view({ phase: 'done' }))).toBe('done');
  expect(phaseKey(view({ phase: 'work', warning: true }))).toBe('warning');
});

test('currentMovement picks the movement per block kind and bounds-checks the index', () => {
  expect(currentMovement(content, block('s1', 0), {}, 1)?.id).toBe('ring-row-high');
  expect(currentMovement(content, block('s1', 0), {}, 2)).toBeNull();
  expect(currentMovement(content, block('s1', 1), {}, 3)?.id).toBe('goblet-squat');
  expect(currentMovement(content, block('s1', 2), { pull: 1 }, 1)?.id).toBe('ring-row');
  expect(currentMovement(content, block('s1', 2), {}, 1)?.id).toBe('ring-row-high');
  expect(currentMovement(content, block('s1', 2), {}, 2)).toBeNull();
});

test('blockTitle numbers the WODs and describes each block', () => {
  expect(blockTitle(content, session('s1'), 0)).toBe('Uppvärmning');
  expect(blockTitle(content, session('s1'), 1)).toBe('Styrka · Goblet squat 4 × 8 · startmätning');
  expect(blockTitle(content, session('s1'), 2)).toBe('WOD 1 · AMRAP 10 min');
  expect(blockTitle(content, session('s2'), 1)).toBe('WOD 1 · 4 varv på tid, maxtid 15 min');
  expect(blockTitle(content, session('s2'), 2)).toBe('WOD 2 · EMOM 8 min');
  expect(blockTitle(content, session('s3'), 1)).toBe('Styrka · Goblet squat 3 × 10');
  expect(blockTitle(content, session('s3'), 2)).toBe('WOD 1 · Intervall 8 × 40 s arbete / 20 s vila');
});

test('itemLines shows warmup text and reps with movement at the chosen level', () => {
  expect(itemLines(content, block('s1', 0), {})).toEqual(['10 långsamma knäböj', '8 lugna ring rows']);
  expect(itemLines(content, block('s1', 2), { pull: 1 })).toEqual(['10 Air squat', '6 Ring row']);
  expect(itemLines(content, block('s1', 1), {})).toEqual([]);
});

test('itemLines shows units, scales reps per movement and omits a missing count', () => {
  const scaled: Content = {
    ...content,
    movements: content.movements.map((m) => (m.id === 'ring-row' ? { ...m, repFactor: 0.5 } : m)),
  };
  const items: Block = {
    kind: 'amrap',
    minutes: 5,
    items: [
      { chainId: 'pull', reps: 9 },
      { chainId: 'pull', reps: 1 },
      { chainId: 'pull', reps: 200, unit: 'm' },
      { chainId: 'squat', reps: 30, unit: 's' },
      { chainId: 'squat', reps: 12, unit: 'kcal' },
    ],
  };
  expect(itemLines(scaled, items, { pull: 1 })).toEqual([
    '5 Ring row',
    '1 Ring row',
    '200 m Ring row',
    '30 s Air squat',
    '12 kcal Air squat',
  ]);
  expect(itemLines(scaled, items, {})[0]).toBe('9 Ring row (hög)');
  expect(itemLines(content, block('s3', 2), {})).toEqual(['Burpee (steg)', 'Ring row (hög)']);
});

test('tapPrompt says what a tap does, and nothing where the clock rules', () => {
  expect(tapPrompt(block('s1', 2), view({ phase: 'work' }))).toBe('Tryck var som helst: nästa rörelse');
  expect(tapPrompt(block('s1', 2), view({ phase: 'countdown' }))).toBeNull();
  expect(tapPrompt(block('s1', 0), view({ phase: 'work' }))).toBe('Tryck var som helst: nästa övning');
  expect(tapPrompt(block('s1', 1), view({ phase: 'work' }))).toBe('Tryck var som helst: setet klart');
  expect(tapPrompt(block('s1', 1), view({ phase: 'rest' }))).toBe('Tryck var som helst: börja nästa set');
  expect(tapPrompt(block('s2', 2), view({ phase: 'work' }))).toBeNull();
  expect(tapPrompt(block('s3', 2), view({ phase: 'rest' }))).toBeNull();
  expect(tapPrompt(block('s1', 2), view({ phase: 'done' }))).toBeNull();
});

test('progressText shows where in the block the athlete is', () => {
  expect(progressText(block('s1', 2), view({ phase: 'countdown' }))).toBe('Gör dig redo');
  expect(progressText(block('s1', 0), view({ itemIndex: 1 }))).toBe('Övning 2 av 2');
  expect(progressText(block('s1', 0), view({ itemIndex: 2 }))).toBe('Övning 2 av 2');
  expect(progressText(block('s1', 1), view({ phase: 'work', round: 1 }))).toBe('Set 2 av 4');
  expect(progressText(block('s1', 1), view({ phase: 'rest', round: 1 }))).toBe('Vila · nästa set 2 av 4');
  expect(progressText(block('s1', 2), view({ round: 2 }))).toBe('Varv 3');
  expect(progressText(block('s2', 1), view({ round: 3 }))).toBe('Varv 4 av 4');
  expect(progressText(block('s2', 2), view({ round: 7 }))).toBe('Minut 8 av 8');
  expect(progressText(block('s3', 2), view({ phase: 'rest', round: 0 }))).toBe('Runda 1 av 8 · vila');
  expect(progressText(block('s1', 2), view({ phase: 'done' }))).toBe('Klart');
});

test('clockCaption explains the digits', () => {
  expect(clockCaption(block('s1', 2), view({ phase: 'countdown' }))).toBe('till start');
  expect(clockCaption(block('s1', 2), view({}))).toBe('kvar av 10:00');
  expect(clockCaption(block('s2', 1), view({}))).toBe('maxtid 15:00');
  expect(clockCaption(block('s2', 2), view({}))).toBe('kvar av minuten');
  expect(clockCaption(block('s3', 2), view({ phase: 'work' }))).toBe('arbete kvar');
  expect(clockCaption(block('s3', 2), view({ phase: 'rest' }))).toBe('vila kvar');
  expect(clockCaption(block('s1', 1), view({ phase: 'work' }))).toBe('set pågår');
  expect(clockCaption(block('s1', 1), view({ phase: 'rest' }))).toBe('vila kvar');
  expect(clockCaption(block('s1', 0), view({}))).toBe('tid');
  expect(clockCaption(block('s1', 2), view({ phase: 'done' }))).toBe('klart');
});

test('suggestedSessionId falls back to the first session for a pointer out of range', () => {
  expect(suggestedSessionId(content.program, { pointer: 1, levels: {}, lastExportAt: null })).toBe('s2');
  expect(suggestedSessionId(content.program, { pointer: 9, levels: {}, lastExportAt: null })).toBe('s1');
});

test('sessionMovementNames lists each movement once at the given levels', () => {
  expect(sessionMovementNames(content, session('s1'), { pull: 1 })).toEqual(['Goblet squat', 'Air squat', 'Ring row']);
  expect(sessionMovementNames(content, session('s2'), {})).toEqual(['Burpee (steg)', 'Ring row (hög)', 'Air squat']);
});

test('buildSets drops and marks rows whose weight or reps do not parse, and saves blank reps as a missed set', () => {
  expect(
    buildSets([
      { weight: '42,5', reps: '8' },
      { weight: '', reps: '8' },
      { weight: '40', reps: 'x' },
      { weight: '45', reps: '6' },
      { weight: '45', reps: '  ' },
      { weight: '', reps: '' },
      { weight: 'x', reps: '' },
    ]),
  ).toEqual({
    sets: [
      { weightKg: 42.5, reps: 8 },
      { weightKg: 45, reps: 6 },
      { weightKg: 45, reps: 0 },
    ],
    invalid: [false, true, true, false, false, true, true],
  });
});

test('amrapCounts takes valid edits and falls back to the engine for invalid ones', () => {
  const engine = { rounds: 3, extraItems: 1 };
  expect(amrapCounts({ rounds: '5', extraItems: '2' }, engine, 3)).toEqual({
    rounds: 5,
    extraItems: 2,
    invalid: { rounds: false, extraItems: false },
  });
  expect(amrapCounts({ rounds: '', extraItems: '3' }, engine, 3)).toEqual({
    rounds: 3,
    extraItems: 1,
    invalid: { rounds: true, extraItems: true },
  });
  expect(amrapCounts({ rounds: 'x', extraItems: '0' }, engine, 3)).toEqual({
    rounds: 3,
    extraItems: 0,
    invalid: { rounds: true, extraItems: false },
  });
});

test('formatKg uses a decimal comma', () => {
  expect(formatKg(42.5)).toBe('42,5');
  expect(formatKg(40)).toBe('40');
});

test('blockResultText describes each kind of result', () => {
  const base = { blockIndex: 1, feel: 'ok' as const, movementIds: [] };
  expect(blockResultText({ ...base, kind: 'strength', sets: [{ weightKg: 40, reps: 8 }, { weightKg: 42.5, reps: 7 }] })).toBe(
    '40 kg × 8, 42,5 kg × 7',
  );
  expect(blockResultText({ ...base, kind: 'strength', sets: [] })).toBe('inga set loggade');
  expect(blockResultText({ ...base, kind: 'amrap', rounds: 3, extraItems: 1, extraReps: 4 })).toBe('3 varv + 1 rörelse + 4 reps');
  expect(blockResultText({ ...base, kind: 'amrap', rounds: 3, extraItems: 0 })).toBe('3 varv');
  expect(blockResultText({ ...base, kind: 'amrap', rounds: 3, extraItems: 1, extraReps: 120, extraUnit: 'm' })).toBe('3 varv + 1 rörelse + 120 m');
  expect(blockResultText({ ...base, kind: 'amrap', rounds: 3, extraItems: 1, extraReps: 9, extraUnit: 'kcal' })).toBe('3 varv + 1 rörelse + 9 kcal');
  expect(blockResultText({ ...base, kind: 'amrap', rounds: 3, extraItems: 1, extraReps: 20, extraUnit: 's' })).toBe('3 varv + 1 rörelse + 20 s');
  expect(blockResultText({ ...base, kind: 'amrap', rounds: 3, extraItems: 1, extraReps: 4, extraUnit: 'reps' })).toBe('3 varv + 1 rörelse + 4 reps');
  expect(blockResultText({ ...base, kind: 'fortime', timeMs: 754_000, capped: false })).toBe('12:34');
  expect(blockResultText({ ...base, kind: 'fortime', timeMs: 900_000, capped: true, rounds: 2, extraItems: 1 })).toBe(
    'maxtid 15:00, 2 varv + 1 rörelse',
  );
  expect(blockResultText({ ...base, kind: 'fortime', timeMs: 120_000, capped: false, rounds: 1, extraItems: 1, skipped: true })).toBe(
    'avbruten efter 1 varv',
  );
  expect(blockResultText({ ...base, kind: 'emom' })).toBe('genomfört');
});

test('weightHistory lists the top weight per strength block, oldest first, per loaded movement', () => {
  const strength = (sets: { weightKg: number; reps: number }[]): BlockLog => ({
    blockIndex: 1,
    kind: 'strength',
    feel: 'ok',
    movementIds: ['goblet-squat'],
    sets,
  });
  const history = weightHistory(content, [
    log(300, [strength([{ weightKg: 24, reps: 8 }])]),
    log(100, [strength([{ weightKg: 16, reps: 8 }, { weightKg: 20, reps: 8 }])]),
    log(200, [strength([])]),
  ]);
  expect(history).toEqual([
    {
      movementId: 'goblet-squat',
      name: 'Goblet squat',
      entries: [
        { endedAt: 100, weightKg: 20 },
        { endedAt: 300, weightKg: 24 },
      ],
    },
  ]);
  expect(weightHistory(content, [])).toEqual([]);
  const withMisses = weightHistory(content, [
    log(100, [strength([{ weightKg: 30, reps: 0 }, { weightKg: 24, reps: 8 }])]),
    log(200, [strength([{ weightKg: 30, reps: 0 }])]),
  ]);
  expect(withMisses).toEqual([{ movementId: 'goblet-squat', name: 'Goblet squat', entries: [{ endedAt: 100, weightKg: 24 }] }]);
});

test('exportReminder separates never exported from a stale export', () => {
  const day: number = 24 * 60 * 60 * 1000;
  const now: number = 100 * day;
  expect(exportReminder({ pointer: 0, levels: {}, lastExportAt: null }, now)).toBe('Loggen har aldrig exporterats.');
  expect(exportReminder({ pointer: 0, levels: {}, lastExportAt: now - 8 * day }, now)).toBe(
    'Det har gått mer än en vecka sedan loggen exporterades.',
  );
  expect(exportReminder({ pointer: 0, levels: {}, lastExportAt: now - day }, now)).toBeNull();
});

test('armPress arms, ignores a confirming press within 500 ms of arming, and confirms after', () => {
  expect(armPress(null, 1_000)).toBe('arm');
  expect(armPress(1_000, 1_000)).toBe('ignore');
  expect(armPress(1_000, 1_499)).toBe('ignore');
  expect(armPress(1_000, 1_500)).toBe('confirm');
  expect(armPress(1_000, 3_000)).toBe('confirm');
});

test('wantsWake holds the lock for an active session in every stage but summary', () => {
  const active = (stage: ActiveSession['stage']): ActiveSession => ({
    logId: 'l',
    sessionId: 's1',
    manual: false,
    startedAt: 0,
    stage,
    blockIndex: 0,
    blockState: null,
    levels: {},
    blocks: [],
  });
  expect(wantsWake(content, null)).toBe(false);
  expect(wantsWake(content, { ...active('block'), sessionId: 'borta' })).toBe(false);
  expect(wantsWake(content, active('prep'))).toBe(true);
  expect(wantsWake(content, active('block'))).toBe(true);
  expect(wantsWake(content, active('log'))).toBe(true);
  expect(wantsWake(content, active('summary'))).toBe(false);
});

test('brokenActiveText reports a missing session, or a missing block in stages that need one', () => {
  const active = (sessionId: string, stage: ActiveSession['stage'], blockIndex: number): ActiveSession => ({
    logId: 'l',
    sessionId,
    manual: false,
    startedAt: 0,
    stage,
    blockIndex,
    blockState: null,
    levels: {},
    blocks: [],
  });
  const count: number = session('s1').blocks.length;
  expect(brokenActiveText(content, active('gone', 'prep', 0))).toBe('Passet gone finns inte längre i programmet.');
  expect(brokenActiveText(content, active('s1', 'block', count))).toBe(
    `Passet s1 har ändrats och block ${String(count + 1)} finns inte längre.`,
  );
  expect(brokenActiveText(content, active('s1', 'log', count))).not.toBeNull();
  expect(brokenActiveText(content, active('s1', 'block', count - 1))).toBeNull();
  expect(brokenActiveText(content, active('s1', 'prep', count))).toBeNull();
  expect(brokenActiveText(content, active('s1', 'summary', count))).toBeNull();
});

describe('checkActive', () => {
  const active = (partial: Partial<ActiveSession>): ActiveSession => ({
    logId: 'l',
    sessionId: 's1',
    manual: false,
    startedAt: 0,
    stage: 'block',
    blockIndex: 1,
    blockState: null,
    levels: {},
    blocks: [],
    ...partial,
  });
  const logged: BlockLog = { blockIndex: 1, kind: 'strength', feel: 'ok', movementIds: ['goblet-squat'], sets: [] };
  const current: string = sessionFingerprint(session('s1'));

  test('ett pass med samma innehåll, eller ett gammalt pass utan fingeravtryck, är ok', () => {
    expect(checkActive(content, active({ fingerprint: current }))).toEqual({ state: 'ok' });
    expect(checkActive(content, active({}))).toEqual({ state: 'ok' });
  });

  test('ändrat innehåll i prep utan loggade block släpps tyst', () => {
    expect(checkActive(content, active({ stage: 'prep', blockIndex: 0, fingerprint: 'gammal' }))).toEqual({ state: 'drop' });
  });

  test('ändrat innehåll mitt i passet visar problemet och erbjuder att spara det loggade', () => {
    expect(checkActive(content, active({ stage: 'log', fingerprint: 'gammal', blocks: [logged] }))).toEqual({
      state: 'broken',
      text: 'Passet s1 har ändrats i en ny version av appen sedan det startades.',
      canSave: true,
    });
    expect(checkActive(content, active({ stage: 'summary', fingerprint: 'gammal', blocks: [logged] }))).toMatchObject({
      state: 'broken',
      canSave: true,
    });
  });

  test('utan loggade block finns inget att spara', () => {
    expect(checkActive(content, active({ fingerprint: 'gammal' }))).toMatchObject({ state: 'broken', canSave: false });
  });

  test('borttaget pass eller block visar problemet, med spara när något är loggat', () => {
    expect(checkActive(content, active({ sessionId: 'gone', blocks: [logged] }))).toEqual({
      state: 'broken',
      text: 'Passet gone finns inte längre i programmet.',
      canSave: true,
    });
    expect(checkActive(content, active({ sessionId: 'gone', stage: 'prep' }))).toMatchObject({ state: 'broken', canSave: false });
    expect(checkActive(content, active({ blockIndex: 9, blocks: [logged] }))).toMatchObject({ state: 'broken', canSave: true });
  });
});

test('exportFileName uses the local date', () => {
  expect(exportFileName(new Date(2026, 11, 4, 23, 30).getTime())).toBe('traningslogg-2026-12-04.json');
});

const loaded: Content = {
  ...content,
  movements: [
    ...content.movements,
    { ...content.movements[0], id: 'back-squat', name: 'Back squat', load: { stepKg: 2.5, minKg: 20 } } as Movement,
    { ...content.movements[0], id: 'front-squat', name: 'Front squat', load: { stepKg: 2.5, minKg: 20 } } as Movement,
    { ...content.movements[0], id: 'kb-swing', name: 'Kettlebell swing', load: { stepKg: 4, minKg: 8, wodKg: [12, 16] } } as Movement,
    { ...content.movements[0], id: 'db-thruster', name: 'Thruster (hantlar)', load: { stepKg: 2.5, minKg: 2.5, wodKg: [7.5, 10], pair: true } } as Movement,
    { ...content.movements[0], id: 'thruster', name: 'Thruster', load: { stepKg: 2.5, minKg: 20, wodKg: [20, 30] } } as Movement,
  ],
  chains: [
    ...content.chains,
    { id: 'kb', name: 'Kettlebell', movementIds: ['kb-swing'] },
    { id: 'thruster', name: 'Thruster', movementIds: ['db-thruster', 'thruster'] },
  ],
};

function strengthBlock(movementId: string, calibrate: boolean = false): Extract<Block, { kind: 'strength' }> {
  return { kind: 'strength', movementId, sets: 5, reps: 5, restSec: 120, calibrate };
}

function liftLog(movementId: string, weightKg: number): SessionLog {
  return log(100, [{ blockIndex: 1, kind: 'strength', feel: 'ok', movementIds: [movementId], targetReps: 5, targetSets: 1, sets: [{ weightKg, reps: 3 }] }]);
}

test('formatLoad shows a pair of dumbbells as two times the weight', () => {
  expect(formatLoad(12, { stepKg: 4, minKg: 8 })).toBe('12 kg');
  expect(formatLoad(7.5, { stepKg: 2.5, minKg: 2.5, pair: true })).toBe('2 × 7,5 kg');
});

test('wodKg picks the weight for weeks 1–4 and 5–8', () => {
  const load = { stepKg: 4, minKg: 8, wodKg: [12, 16] as [number, number] };
  expect(wodKg(load, 1)).toBe(12);
  expect(wodKg(load, 4)).toBe(12);
  expect(wodKg(load, 5)).toBe(16);
  expect(wodKg(load, 8)).toBe(16);
  expect(wodKg({ stepKg: 4, minKg: 8 }, 1)).toBeNull();
  expect(wodKg(null, 1)).toBeNull();
});

test('strengthTarget shows reps and today’s weight, or what to do without one', () => {
  expect(strengthTarget(loaded, strengthBlock('back-squat'), [liftLog('back-squat', 42.5)])).toBe('5 reps · 42,5 kg');
  expect(strengthTarget(loaded, strengthBlock('back-squat'), [])).toBe('5 reps · välj vikt');
  expect(strengthTarget(loaded, strengthBlock('back-squat', true), [liftLog('back-squat', 42.5)])).toBe('5 reps · öka till 42,5 kg');
  expect(strengthTarget(loaded, strengthBlock('back-squat', true), [])).toBe('5 reps · öka vikten');
  expect(strengthTarget(loaded, strengthBlock('db-thruster'), [liftLog('db-thruster', 10)])).toBe('5 reps · 2 × 10 kg');
  expect(strengthTarget(loaded, strengthBlock('air-squat'), [])).toBe('5 reps');
});

test('itemLines adds the WOD weight for the session week, at the chosen level', () => {
  const wod: Block = {
    kind: 'amrap',
    minutes: 12,
    items: [
      { chainId: 'kb', reps: 15 },
      { chainId: 'thruster', reps: 10 },
      { chainId: 'squat', reps: 20 },
    ],
  };
  expect(itemLines(loaded, wod, {}, 2)).toEqual(['15 Kettlebell swing · 12 kg', '10 Thruster (hantlar) · 2 × 7,5 kg', '20 Air squat']);
  expect(itemLines(loaded, wod, { thruster: 1 }, 6)).toEqual(['15 Kettlebell swing · 16 kg', '10 Thruster · 30 kg', '20 Air squat']);
  expect(itemLines(loaded, wod, {})).toEqual(['15 Kettlebell swing', '10 Thruster (hantlar)', '20 Air squat']);
});

test('prepLoadRows lists strength weights with the bar note once, then each loaded WOD movement once', () => {
  const s: Session = {
    id: 'w',
    week: 2,
    number: 1,
    plannedMinutes: 50,
    equipment: [],
    blocks: [
      strengthBlock('back-squat'),
      strengthBlock('front-squat'),
      { kind: 'amrap', minutes: 10, items: [{ chainId: 'kb', reps: 15 }, { chainId: 'thruster', reps: 10 }, { chainId: 'squat', reps: 10 }] },
      { kind: 'emom', minutes: 8, items: [{ chainId: 'kb', reps: 10 }] },
    ],
  };
  const logs: SessionLog[] = [liftLog('back-squat', 42.5)];
  expect(prepLoadRows(loaded, s, {}, logs)).toEqual({
    strength: ['Back squat: 42,5 kg totalt, stången väger 20 kg', 'Front squat: välj en vikt du klarar 5 reps med (totalvikt)'],
    wod: ['WOD · Kettlebell swing: 12 kg', 'WOD · Thruster (hantlar): 2 × 7,5 kg'],
  });
  expect(prepLoadRows(loaded, s, { thruster: 1 }, logs).wod).toEqual(['WOD · Kettlebell swing: 12 kg', 'WOD · Thruster: 20 kg totalt']);
  expect(prepLoadRows(loaded, { ...s, week: 5 }, {}, logs).wod).toEqual(['WOD · Kettlebell swing: 16 kg', 'WOD · Thruster (hantlar): 2 × 10 kg']);
});

test('prepLoadRows keeps the old texts for calibration and lighter loads', () => {
  const s: Session = { ...session('s1'), blocks: [strengthBlock('goblet-squat', true), strengthBlock('back-squat', true)] };
  expect(prepLoadRows(loaded, s, {}, []).strength).toEqual([
    'Goblet squat: startmätning, öka vikten set för set',
    'Back squat: startmätning, öka vikten set för set (totalvikt, stången väger 20 kg)',
  ]);
  expect(prepLoadRows(loaded, s, {}, [liftLog('back-squat', 40)]).strength).toEqual([
    'Goblet squat: startmätning, öka vikten set för set',
    'Back squat: öka set för set till 40 kg totalt, stången väger 20 kg',
  ]);
  expect(prepLoadRows(content, session('s1'), {}, [])).toEqual({ strength: ['Goblet squat: startmätning, öka vikten set för set'], wod: [] });
  const bodyweight: Session = { ...session('s1'), blocks: [strengthBlock('air-squat')] };
  expect(prepLoadRows(content, bodyweight, {}, [])).toEqual({ strength: [], wod: [] });
});

test('levelChains keeps only chains with more than one level, in the given order', () => {
  expect(levelChains(content.chains).map((c) => c.id)).toEqual(['pull', 'burpee']);
  expect(levelChains([])).toEqual([]);
});

test('extraLabel names what is counted for the movement the clock stopped in', () => {
  const wod: Block = {
    kind: 'amrap',
    minutes: 10,
    items: [{ chainId: 'pull', reps: 5 }, { chainId: 'squat', reps: 200, unit: 'm' }, { chainId: 'squat', reps: 10, unit: 'kcal' }, { chainId: 'squat', reps: 30, unit: 's' }],
  };
  expect(extraLabel(wod, 0)).toBe('Reps');
  expect(extraLabel(wod, 1)).toBe('Meter');
  expect(extraLabel(wod, 2)).toBe('Kalorier');
  expect(extraLabel(wod, 3)).toBe('Sekunder');
  expect(extraLabel(wod, 4)).toBe('Reps');
  expect(extraLabel(block('s1', 1), 0)).toBe('Reps');
});

test('forTimeLogText says a skipped for-time block was aborted instead of showing its clock', () => {
  expect(forTimeLogText({ timeMs: 754_000, capped: false })).toBe('12:34');
  expect(forTimeLogText({ timeMs: 900_000, capped: true, rounds: 2 })).toBe('15:00 (maxtid)');
  expect(forTimeLogText({ timeMs: 120_000, capped: false, rounds: 1, skipped: true })).toBe('Avbrutet efter 1 varv');
  expect(forTimeLogText({ timeMs: 5_000, capped: false, skipped: true })).toBe('Avbrutet efter 0 varv');
});

describe('finishedExport', () => {
  const summary: ActiveSession = {
    logId: 'today',
    sessionId: 's1',
    manual: false,
    startedAt: 10,
    stage: 'summary',
    blockIndex: 2,
    blockState: null,
    levels: {},
    blocks: [],
  };
  const settings = { pointer: 0, levels: { pull: 1 }, lastExportAt: null };

  test('exports the finished session with the pointer it will have after finishing', () => {
    const exported = finishedExport(content.program, [log(5, [])], settings, summary, 99);
    expect(exported.settings).toEqual({ pointer: 1, levels: { pull: 1 }, lastExportAt: null });
    expect(exported.logs.map((l: SessionLog) => l.id)).toEqual(['l5', 'today']);
    expect(exported.logs[1]).toMatchObject({ finished: true, countsAsDone: true, endedAt: 99 });
  });

  test('a manually chosen session leaves the pointer alone', () => {
    expect(finishedExport(content.program, [], settings, { ...summary, manual: true }, 99).settings.pointer).toBe(0);
  });
});

describe('logs whose session is no longer in the content', () => {
  const retired: SessionLog = { ...log(100, []), sessionId: 'gammalt' };
  const strength: BlockLog = { blockIndex: 1, kind: 'strength', feel: 'ok', movementIds: ['goblet-squat'], sets: [] };

  test('logTitle names a known session and gives a neutral title otherwise', () => {
    expect(logTitle(content, log(100, []))).toBe('Vecka 1, pass 1');
    expect(logTitle(content, retired)).toBe('Pass ur ett äldre program');
  });

  test('logBlockLabel uses the block title when the session and block exist, a neutral label otherwise', () => {
    expect(logBlockLabel(content, log(100, []), strength)).toBe('Styrka · Goblet squat 4 × 8 · startmätning');
    expect(logBlockLabel(content, retired, strength)).toBe('Styrka · Goblet squat');
    expect(logBlockLabel(content, retired, { ...strength, movementIds: ['okänd'] })).toBe('Styrka · okänd');
    expect(logBlockLabel(content, retired, { blockIndex: 2, kind: 'amrap', feel: 'ok', movementIds: [] })).toBe('AMRAP');
    expect(logBlockLabel(content, retired, { blockIndex: 2, kind: 'fortime', feel: 'ok', movementIds: [] })).toBe('På tid');
    expect(logBlockLabel(content, retired, { blockIndex: 2, kind: 'emom', feel: 'ok', movementIds: [] })).toBe('EMOM');
    expect(logBlockLabel(content, retired, { blockIndex: 2, kind: 'interval', feel: 'ok', movementIds: [] })).toBe('Intervall');
    expect(logBlockLabel(content, log(100, []), { ...strength, blockIndex: 9 })).toBe('Styrka · Goblet squat');
  });
});

test('sessionsByWeek groups the program in order, one group per week', () => {
  expect(sessionsByWeek(content).map((g) => [g.week, g.sessions.map((x: Session) => x.id)])).toEqual([[1, ['s1', 's2', 's3']]]);
  const many: Session[] = Array.from({ length: 24 }, (_v: unknown, i: number) => ({
    ...session('s1'),
    id: `p${String(i + 1)}`,
    week: Math.floor(i / 3) + 1,
    number: (i % 3) + 1,
  }));
  const program: Content = { ...content, sessions: [...many].reverse(), program: { id: 'p', sessionIds: [...many.map((x) => x.id), 'saknas'] } };
  const groups = sessionsByWeek(program);
  expect(groups.map((g) => g.week)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  expect(groups.every((g) => g.sessions.length === 3)).toBe(true);
  expect(groups[7]?.sessions.map((x: Session) => x.number)).toEqual([1, 2, 3]);
});

test('uppvärmningslistan börjar alltid med pågående övning, WOD-listan visas hel', () => {
  const warmup: Block = { kind: 'warmup', items: ['a', 'b', 'c'].map((text: string) => ({ movementId: 'air-squat', text })) };
  const wod: Block = { kind: 'amrap', minutes: 5, items: [{ chainId: 'squat', reps: 5 }, { chainId: 'squat', reps: 5 }] };
  const at = (itemIndex: number): BlockView => ({ itemIndex }) as BlockView;
  expect([0, 2, 3].map((i: number) => visibleFrom(warmup, at(i)))).toEqual([0, 2, 2]);
  expect(visibleFrom(wod, at(1))).toBe(0);
});
