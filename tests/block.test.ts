import { describe, expect, test } from 'vitest';
import type { Block } from '../src/content/types';
import {
  advance,
  resultOf,
  startBlock,
  viewBlock,
  type BlockEvent,
  type BlockState,
} from '../src/engine/block';

type Timed = [BlockEvent['type'], number];

function run(block: Block, events: Timed[], start: number = 0): BlockState {
  let s: BlockState = startBlock(block, start);
  for (const [type, t] of events) s = advance(block, s, { type } as BlockEvent, t);
  return s;
}

const amrap: Block = {
  kind: 'amrap',
  minutes: 10,
  items: [
    { chainId: 'pull', reps: 10 },
    { chainId: 'squat', reps: 12 },
    { chainId: 'burpee', reps: 8 },
  ],
};
const fortime: Block = {
  kind: 'fortime',
  rounds: 3,
  capMinutes: 5,
  items: [
    { chainId: 'a', reps: 5 },
    { chainId: 'b', reps: 5 },
  ],
};
const emom: Block = {
  kind: 'emom',
  minutes: 10,
  items: [
    { chainId: 'a', reps: 5 },
    { chainId: 'b', reps: 5 },
  ],
};
const interval: Block = {
  kind: 'interval',
  workSec: 20,
  restSec: 10,
  rounds: 8,
  items: [{ chainId: 'a', reps: 1 }],
};
const strength: Block = { kind: 'strength', movementId: 'squat', sets: 3, reps: 5, restSec: 90, calibrate: false };
const warmup: Block = {
  kind: 'warmup',
  items: [
    { movementId: 'a', text: 'x' },
    { movementId: 'b', text: 'y' },
  ],
};

describe('block engine', () => {
  test('amrap: nedräkning, tre tryck = ett varv, slut efter 10 min', () => {
    let s: BlockState = startBlock(amrap, 0);
    expect(s.phase).toBe('countdown');
    s = advance(amrap, s, { type: 'tap' }, 5_000);
    expect(s.itemIndex).toBe(0);
    s = advance(amrap, s, { type: 'tick' }, 10_000);
    expect(s.phase).toBe('work');
    for (const t of [20_000, 30_000, 40_000]) s = advance(amrap, s, { type: 'tap' }, t);
    expect([s.round, s.itemIndex]).toEqual([1, 0]);
    s = advance(amrap, s, { type: 'tap' }, 50_000);
    s = advance(amrap, s, { type: 'tick' }, 610_000);
    expect(s.phase).toBe('done');
    expect(resultOf(amrap, s)).toEqual({ rounds: 1, extraItems: 1 });
  });

  test('dubbeltryck inom 400 ms räknas som ett', () => {
    let s: BlockState = run(amrap, [['tick', 10_000]]);
    s = advance(amrap, s, { type: 'tap' }, 20_000);
    s = advance(amrap, s, { type: 'tap' }, 20_300);
    expect(s.itemIndex).toBe(1);
    s = advance(amrap, s, { type: 'tap' }, 20_400);
    expect(s.itemIndex).toBe(2);
  });

  test('paus fryser klockan', () => {
    let s: BlockState = run(amrap, [['tick', 10_000], ['pause', 70_000]]);
    expect(viewBlock(amrap, s, 100_000).clockMs).toBe(540_000);
    s = advance(amrap, s, { type: 'tick' }, 100_000);
    expect(s.phase).toBe('work');
    s = advance(amrap, s, { type: 'resume' }, 130_000);
    expect(viewBlock(amrap, s, 130_000).clockMs).toBe(540_000);
    expect(advance(amrap, s, { type: 'tick' }, 669_999).phase).toBe('work');
    expect(advance(amrap, s, { type: 'tick' }, 670_000).phase).toBe('done');
  });

  test('pause under paus och resume utan paus ändrar inget', () => {
    const paused: BlockState = run(amrap, [['tick', 10_000], ['pause', 20_000]]);
    expect(advance(amrap, paused, { type: 'pause' }, 25_000)).toBe(paused);
    const running: BlockState = run(amrap, [['tick', 10_000]]);
    expect(advance(amrap, running, { type: 'resume' }, 25_000)).toBe(running);
    expect(advance(amrap, paused, { type: 'tap' }, 30_000)).toBe(paused);
  });

  test('fortime: 3 varv × 2 rörelser, sjätte trycket avslutar med tiden', () => {
    let s: BlockState = run(fortime, [['tick', 10_000]]);
    for (const t of [40_000, 70_000, 100_000, 130_000, 160_000]) s = advance(fortime, s, { type: 'tap' }, t);
    expect(s.phase).toBe('work');
    s = advance(fortime, s, { type: 'tap' }, 190_000);
    expect(s.phase).toBe('done');
    expect(resultOf(fortime, s)).toEqual({ timeMs: 180_000, capped: false, rounds: 3, extraItems: 0 });
  });

  test('fortime: maxtiden avslutar med capped', () => {
    let s: BlockState = run(fortime, [['tick', 10_000], ['tap', 40_000], ['tap', 70_000], ['tap', 100_000]]);
    s = advance(fortime, s, { type: 'tick' }, 310_000);
    expect(s.phase).toBe('done');
    expect(s.capped).toBe(true);
    expect(resultOf(fortime, s)).toEqual({ timeMs: 300_000, capped: true, rounds: 1, extraItems: 1 });
  });

  test('fortime: ett enda sent tick hamnar i done med capped', () => {
    const s: BlockState = advance(fortime, startBlock(fortime, 0), { type: 'tick' }, 9_999_999);
    expect(s.phase).toBe('done');
    expect(s.capped).toBe(true);
  });

  test('emom: tryck gör inget, rätt rörelse per minut', () => {
    const s: BlockState = run(emom, [['tap', 20_000], ['tick', 10_000 + 125_000]]);
    const v = viewBlock(emom, s, 10_000 + 125_000);
    expect([v.itemIndex, v.round]).toEqual([0, 2]);
    expect(v.clockMs).toBe(55_000);
    expect(v.clockDirection).toBe('down');
    expect(viewBlock(emom, startBlock(emom, 0), 10_000 + 61_000).itemIndex).toBe(1);
  });

  test('emom: klart efter alla minuter', () => {
    expect(advance(emom, startBlock(emom, 0), { type: 'tick' }, 10_000 + 600_000).phase).toBe('done');
  });

  test('interval 20/10 × 8: ett sent tick landar rätt', () => {
    let s: BlockState = advance(interval, startBlock(interval, 0), { type: 'tick' }, 10_000 + 95_000);
    expect(s.phase).toBe('work');
    expect(s.round).toBe(3);
    s = advance(interval, startBlock(interval, 0), { type: 'tick' }, 10_000 + 85_000);
    expect(s.phase).toBe('rest');
    expect(s.round).toBe(2);
  });

  test('interval: samma tillstånd som många punktliga tick', () => {
    let many: BlockState = startBlock(interval, 0);
    for (let t = 1_000; t <= 105_000; t += 1_000) many = advance(interval, many, { type: 'tick' }, t);
    const late: BlockState = advance(interval, startBlock(interval, 0), { type: 'tick' }, 105_000);
    expect(late).toEqual(many);
  });

  test('emom och interval: ett sent tick förbi slutet ger samma tillstånd som punktliga tick', () => {
    const cases: [Block, number][] = [
      [emom, 10_000 + 600_000],
      [interval, 10_000 + 240_000],
    ];
    for (const [block, endAt] of cases) {
      let many: BlockState = startBlock(block, 0);
      for (let t = 1_000; t <= endAt; t += 1_000) many = advance(block, many, { type: 'tick' }, t);
      expect(many.phase).toBe('done');
      expect(advance(block, startBlock(block, 0), { type: 'tick' }, endAt)).toEqual(many);
      expect(advance(block, startBlock(block, 0), { type: 'tick' }, endAt + 90_000)).toEqual(many);
    }
  });

  test('interval: klart efter 8 varv', () => {
    const s: BlockState = advance(interval, startBlock(interval, 0), { type: 'tick' }, 10_000 + 240_000);
    expect(s.phase).toBe('done');
    expect(advance(interval, startBlock(interval, 0), { type: 'tick' }, 10_000 + 239_000).phase).toBe('rest');
  });

  test('strength 3×5 vila 90: tryck → vila → auto tillbaka → sista setet avslutar', () => {
    let s: BlockState = startBlock(strength, 0);
    expect(s.phase).toBe('work');
    s = advance(strength, s, { type: 'tap' }, 30_000);
    expect(s.phase).toBe('rest');
    s = advance(strength, s, { type: 'tick' }, 119_999);
    expect(s.phase).toBe('rest');
    s = advance(strength, s, { type: 'tick' }, 120_000);
    expect([s.phase, s.setIndex]).toEqual(['work', 1]);
    s = advance(strength, s, { type: 'tap' }, 150_000);
    s = advance(strength, s, { type: 'tap' }, 200_000);
    expect([s.phase, s.setIndex]).toEqual(['work', 2]);
    s = advance(strength, s, { type: 'tap' }, 330_000);
    expect(s.phase).toBe('done');
    expect(resultOf(strength, s)).toEqual({ setsDone: 3 });
  });

  test('strength: tryck under vila avbryter vilan', () => {
    let s: BlockState = run(strength, [['tap', 30_000], ['tap', 40_000]]);
    expect([s.phase, s.setIndex]).toEqual(['work', 1]);
    s = advance(strength, s, { type: 'tick' }, 41_000);
    expect(viewBlock(strength, s, 41_000).clockMs).toBe(1_000);
    expect(viewBlock(strength, s, 41_000).clockDirection).toBe('up');
  });

  test('strength: vilans klocka räknar ned och varnar sista 10 s', () => {
    const s: BlockState = run(strength, [['tap', 30_000]]);
    const v = viewBlock(strength, s, 30_000 + 81_000);
    expect(v.phase).toBe('rest');
    expect(v.clockMs).toBe(9_000);
    expect(v.warning).toBe(true);
    expect(viewBlock(strength, s, 30_000 + 79_000).warning).toBe(false);
  });

  test('strength: skip under vila räknar det klara setet', () => {
    const s: BlockState = run(strength, [['tap', 30_000], ['skip', 40_000]]);
    expect(resultOf(strength, s)).toEqual({ setsDone: 1 });
  });

  test('warmup: tryck går till nästa rad, efter sista done, klockan räknar upp', () => {
    let s: BlockState = startBlock(warmup, 0);
    expect(viewBlock(warmup, s, 5_000)).toMatchObject({ clockMs: 5_000, clockDirection: 'up', phase: 'work' });
    s = advance(warmup, s, { type: 'tap' }, 5_000);
    expect(s.itemIndex).toBe(1);
    s = advance(warmup, s, { type: 'tap' }, 9_000);
    expect(s.phase).toBe('done');
    expect(resultOf(warmup, s)).toEqual({});
  });

  test('warning sista 10 s', () => {
    const s: BlockState = run(amrap, [['tick', 10_000]]);
    expect(viewBlock(amrap, s, 601_000).warning).toBe(true);
    expect(viewBlock(amrap, s, 599_000).warning).toBe(false);
    expect(viewBlock(amrap, s, 610_000).warning).toBe(false);
  });

  test('interval 20/10: arbetet varnar sista 10 s, vilan visas som vila hela tiden', () => {
    const s: BlockState = startBlock(interval, 0);
    const work = (ms: number) => viewBlock(interval, s, 10_000 + ms);
    expect(work(5_000)).toMatchObject({ phase: 'work', warning: false });
    expect(work(9_999)).toMatchObject({ phase: 'work', warning: false });
    expect(work(10_001)).toMatchObject({ phase: 'work', warning: true });
    expect(work(19_999)).toMatchObject({ phase: 'work', warning: true });
    for (const ms of [20_000, 20_001, 25_000, 29_999]) {
      expect(work(ms)).toMatchObject({ phase: 'rest', warning: false });
    }
  });

  test('första trycket inom 400 ms från blockets start ignoreras, efter godtas', () => {
    expect(advance(warmup, startBlock(warmup, 1_000), { type: 'tap' }, 1_399).itemIndex).toBe(0);
    expect(advance(warmup, startBlock(warmup, 1_000), { type: 'tap' }, 1_400).itemIndex).toBe(1);
    expect(advance(strength, startBlock(strength, 1_000), { type: 'tap' }, 1_200).phase).toBe('work');
    expect(advance(strength, startBlock(strength, 1_000), { type: 'tap' }, 1_400).phase).toBe('rest');
  });

  test('fortime: skip före sista varvet markeras som avbrutet, maxtid och klart gör det inte', () => {
    const skipped: BlockState = run(fortime, [['tick', 10_000], ['tap', 40_000], ['tap', 70_000], ['tap', 100_000], ['skip', 130_000]]);
    expect(resultOf(fortime, skipped)).toEqual({ timeMs: 120_000, capped: false, rounds: 1, extraItems: 1, skipped: true });
    const capped: BlockState = advance(fortime, startBlock(fortime, 0), { type: 'tick' }, 310_000);
    expect(resultOf(fortime, capped)).not.toHaveProperty('skipped');
  });

  test('nedräkningen varnar inte', () => {
    const v = viewBlock(amrap, startBlock(amrap, 0), 3_000);
    expect(v).toMatchObject({ phase: 'countdown', clockMs: 7_000, clockDirection: 'down', warning: false });
  });

  test('skip avslutar direkt', () => {
    let s: BlockState = run(amrap, [['tick', 10_000], ['tap', 20_000], ['skip', 30_000]]);
    expect(s.phase).toBe('done');
    expect(s.finishedAt).toBe(30_000);
    expect(resultOf(amrap, s)).toEqual({ rounds: 0, extraItems: 1 });
    s = run(fortime, [['skip', 4_000]]);
    expect(resultOf(fortime, s)).toMatchObject({ timeMs: 0, capped: false });
    s = run(fortime, [['tick', 10_000], ['pause', 20_000], ['skip', 50_000]]);
    expect(resultOf(fortime, s)).toMatchObject({ timeMs: 10_000 });
  });

  test('händelser i done ändrar inget', () => {
    const s: BlockState = run(amrap, [['skip', 1_000]]);
    for (const type of ['tap', 'tick', 'pause', 'resume', 'skip'] as const) {
      expect(advance(amrap, s, { type }, 99_000)).toBe(s);
    }
  });

  test('advance ändrar inte indatat', () => {
    const blocks: Block[] = [amrap, fortime, emom, interval, strength, warmup];
    for (const block of blocks) {
      const s: BlockState = Object.freeze(startBlock(block, 0));
      const snapshot: string = JSON.stringify(s);
      for (const type of ['tap', 'tick', 'pause', 'resume', 'skip'] as const) {
        expect(() => advance(block, s, { type }, 15_000)).not.toThrow();
        expect(advance(block, s, { type }, 15_000)).toEqual(advance(block, s, { type }, 15_000));
      }
      expect(JSON.stringify(s)).toBe(snapshot);
    }
  });
});
