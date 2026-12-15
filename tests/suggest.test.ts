import { describe, expect, test } from 'vitest';
import type { Chain, Load } from '../src/content/types';
import { suggestLevel } from '../src/suggest/scaling';
import { hasWorkingWeight, suggestWeight } from '../src/suggest/strength';
import type { BlockLog, Feel, SessionLog } from '../src/store/types';

const BAR: Load = { stepKg: 2.5, minKg: 2.5 };
const KETTLEBELL: Load = { stepKg: 4, minKg: 8 };

let counter = 0;

function reorder(logs: SessionLog[], order: number[]): SessionLog[] {
  return order.flatMap((i: number) => logs.slice(i, i + 1));
}

function session(endedAt: number, blocks: BlockLog[]): SessionLog {
  counter += 1;
  return {
    id: `log-${counter}`,
    sessionId: 's1',
    startedAt: endedAt - 1000,
    endedAt,
    finished: true,
    countsAsDone: true,
    manual: false,
    blocks,
  };
}

function strengthBlock(
  weight: number,
  repsPerSet: number[],
  targetReps: number,
  calibrate: boolean = false,
  movementId: string = 'squat',
): BlockLog {
  return {
    blockIndex: 0,
    kind: 'strength',
    feel: 'ok',
    movementIds: [movementId],
    calibrate,
    targetReps,
    sets: repsPerSet.map((reps: number) => ({ weightKg: weight, reps })),
  };
}

function strengthLog(
  endedAt: number,
  weight: number,
  repsPerSet: number[],
  targetReps: number,
  calibrate: boolean = false,
  movementId: string = 'squat',
): SessionLog {
  return session(endedAt, [strengthBlock(weight, repsPerSet, targetReps, calibrate, movementId)]);
}

describe('suggestWeight', () => {
  test('ingen historik → null', () => {
    expect(suggestWeight('squat', BAR, [])).toBeNull();
  });

  test('startmätning 20/30/40 → 35', () => {
    const block: BlockLog = {
      blockIndex: 0,
      kind: 'strength',
      feel: 'ok',
      movementIds: ['squat'],
      calibrate: true,
      targetReps: 5,
      sets: [
        { weightKg: 20, reps: 5 },
        { weightKg: 30, reps: 5 },
        { weightKg: 40, reps: 5 },
      ],
    };
    expect(suggestWeight('squat', BAR, [session(1, [block])])).toBe(35);
  });

  test('klarade 3×5 på 40 → 42,5', () => {
    expect(suggestWeight('squat', BAR, [strengthLog(1, 40, [5, 5, 5], 5)])).toBe(42.5);
  });

  test('missade på 40 → 40', () => {
    expect(suggestWeight('squat', BAR, [strengthLog(1, 40, [5, 5, 4], 5)])).toBe(40);
  });

  test('missade två gånger på 40 → 35', () => {
    const logs: SessionLog[] = [strengthLog(1, 40, [5, 4, 3], 5), strengthLog(2, 40, [5, 5, 4], 5)];
    expect(suggestWeight('squat', BAR, logs)).toBe(35);
  });

  test('missade på 40, sedan på 42,5 → 42,5', () => {
    const logs: SessionLog[] = [strengthLog(1, 40, [5, 5, 4], 5), strengthLog(2, 42.5, [5, 4, 4], 5)];
    expect(suggestWeight('squat', BAR, logs)).toBe(42.5);
  });

  test('klarade, sedan missade på samma vikt → samma vikt', () => {
    const logs: SessionLog[] = [strengthLog(1, 40, [5, 5, 5], 5), strengthLog(2, 40, [5, 5, 4], 5)];
    expect(suggestWeight('squat', BAR, logs)).toBe(40);
  });

  test('andra rörelsers loggar påverkar inte', () => {
    const logs: SessionLog[] = [
      strengthLog(1, 40, [5, 5, 5], 5),
      strengthLog(2, 100, [5, 5, 5], 5, false, 'deadlift'),
    ];
    expect(suggestWeight('squat', BAR, logs)).toBe(42.5);
    expect(suggestWeight('press', BAR, logs)).toBeNull();
  });

  test('block som inte är styrka räknas inte', () => {
    const amrap: BlockLog = { blockIndex: 1, kind: 'amrap', feel: 'ok', movementIds: ['squat'], rounds: 5 };
    expect(suggestWeight('squat', BAR, [session(1, [amrap])])).toBeNull();
  });

  test('styrkelogg utan set hoppas över helt', () => {
    const empty: BlockLog = {
      blockIndex: 0,
      kind: 'strength',
      feel: 'ok',
      movementIds: ['squat'],
      targetReps: 5,
      sets: [],
    };
    const logs: SessionLog[] = [strengthLog(1, 40, [5, 5, 5], 5), session(2, [empty])];
    expect(suggestWeight('squat', BAR, logs)).toBe(42.5);
    expect(suggestWeight('squat', BAR, [session(1, [empty])])).toBeNull();
  });

  test('block utan targetReps räknas som missat', () => {
    const block: BlockLog = {
      blockIndex: 0,
      kind: 'strength',
      feel: 'ok',
      movementIds: ['squat'],
      sets: [{ weightKg: 40, reps: 5 }],
    };
    expect(suggestWeight('squat', BAR, [session(1, [block])])).toBe(40);
  });

  test('2 av 3 set på målreps räknas inte som klarat → samma vikt', () => {
    const block: BlockLog = { ...strengthBlock(40, [5, 5], 5), targetSets: 3 };
    expect(suggestWeight('squat', BAR, [session(1, [block])])).toBe(40);
  });

  test('alla 3 set på målreps med targetSets 3 → upp', () => {
    const block: BlockLog = { ...strengthBlock(40, [5, 5, 5], 5), targetSets: 3 };
    expect(suggestWeight('squat', BAR, [session(1, [block])])).toBe(42.5);
  });

  test('logg utan targetSets bedöms som förut, efter loggade set', () => {
    expect(suggestWeight('squat', BAR, [strengthLog(1, 40, [5, 5], 5)])).toBe(42.5);
  });

  test('startmätning: ett set med 0 reps styr inte vikten', () => {
    const block: BlockLog = {
      ...strengthBlock(0, [], 5, true),
      sets: [
        { weightKg: 50, reps: 0 },
        { weightKg: 40, reps: 5 },
      ],
    };
    expect(suggestWeight('squat', BAR, [session(1, [block])])).toBe(35);
  });

  test('ett tyngre set med 0 reps ger missat block och den lättare vikten igen', () => {
    const block: BlockLog = {
      ...strengthBlock(0, [], 5),
      targetSets: 3,
      sets: [
        { weightKg: 50, reps: 0 },
        { weightKg: 40, reps: 5 },
        { weightKg: 40, reps: 5 },
      ],
    };
    expect(suggestWeight('squat', BAR, [session(1, [block])])).toBe(40);
  });

  test('block med bara 0-repsset hoppas över till förmån för föregående block', () => {
    const failed: BlockLog = { ...strengthBlock(0, [], 5), sets: [{ weightKg: 50, reps: 0 }] };
    expect(suggestWeight('squat', BAR, [strengthLog(1, 40, [5, 5, 5], 5), session(2, [failed])])).toBe(42.5);
    expect(suggestWeight('squat', BAR, [session(1, [failed])])).toBeNull();
  });

  test('startmätning räknas aldrig som miss eller succé', () => {
    const logs: SessionLog[] = [
      strengthLog(1, 40, [5, 5, 5], 5),
      strengthLog(2, 80, [5, 5, 4], 5, true),
      strengthLog(3, 40, [5, 5, 4], 5),
    ];
    expect(suggestWeight('squat', BAR, logs)).toBe(40);
  });

  test('två missar kring en startmätning ger fortfarande deload', () => {
    const logs: SessionLog[] = [
      strengthLog(1, 40, [5, 5, 4], 5),
      strengthLog(2, 80, [5, 5, 5], 5, true),
      strengthLog(3, 40, [5, 5, 4], 5),
    ];
    expect(suggestWeight('squat', BAR, logs)).toBe(35);
  });

  test('när programmet börjar om gäller loggens arbetsvikt, inte en ny startmätning', () => {
    const logs: SessionLog[] = [strengthLog(1, 85, [5, 5, 5], 5), strengthLog(2, 87.5, [5], 5, true)];
    expect(suggestWeight('squat', BAR, logs)).toBe(87.5);
    expect(hasWorkingWeight('squat', logs)).toBe(true);
  });

  test('upprepad startmätning utan arbetsset: den senaste styr', () => {
    const logs: SessionLog[] = [strengthLog(1, 40, [5], 5, true), strengthLog(2, 60, [5], 5, true)];
    expect(suggestWeight('squat', BAR, logs)).toBe(50);
    expect(hasWorkingWeight('squat', logs)).toBe(false);
  });

  test('avrundar exakta halvor uppåt', () => {
    expect(suggestWeight('squat', BAR, [strengthLog(1, 100, [5], 5, true)])).toBe(85);
    const deload: SessionLog[] = [strengthLog(1, 37.5, [4], 5), strengthLog(2, 37.5, [4], 5)];
    expect(suggestWeight('squat', BAR, deload)).toBe(35);
  });

  test('kettlebell går upp ett helt steg', () => {
    expect(suggestWeight('squat', KETTLEBELL, [strengthLog(1, 16, [8, 8, 8], 8)])).toBe(20);
  });

  test('avlastning går alltid ner minst ett steg, men aldrig under minsta vikten', () => {
    const missed = (kg: number): SessionLog[] => [strengthLog(1, kg, [4], 8), strengthLog(2, kg, [4], 8)];
    expect(suggestWeight('squat', KETTLEBELL, missed(20))).toBe(16);
    expect(suggestWeight('squat', BAR, missed(10))).toBe(7.5);
    expect(suggestWeight('squat', KETTLEBELL, missed(8))).toBe(8);
  });

  test('föreslår aldrig mindre än tom stång', () => {
    expect(suggestWeight('squat', { stepKg: 2.5, minKg: 20 }, [strengthLog(1, 20, [5], 5, true)])).toBe(20);
  });

  test('osorterad indata ger samma resultat som sorterad', () => {
    const sorted: SessionLog[] = [
      strengthLog(1, 40, [5, 5, 5], 5),
      strengthLog(2, 40, [5, 5, 4], 5),
      strengthLog(3, 40, [5, 4, 3], 5),
    ];
    const shuffled: SessionLog[] = reorder(sorted, [1, 2, 0]);
    expect(suggestWeight('squat', BAR, shuffled)).toBe(suggestWeight('squat', BAR, sorted));
    expect(suggestWeight('squat', BAR, shuffled)).toBe(35);
  });

  test('muterar inte indata', () => {
    const logs: SessionLog[] = [strengthLog(2, 40, [5, 5, 4], 5), strengthLog(1, 40, [5, 4, 3], 5)];
    const ids: string[] = logs.map((l: SessionLog) => l.id);
    const snapshot: string = JSON.stringify(logs);
    suggestWeight('squat', BAR, logs);
    expect(logs.map((l: SessionLog) => l.id)).toEqual(ids);
    expect(JSON.stringify(logs)).toBe(snapshot);
  });

  test('aldrig under minsta avrundning', () => {
    const tiny: SessionLog[] = [strengthLog(1, 1, [5], 5, true)];
    expect(suggestWeight('squat', BAR, tiny)).toBe(BAR.minKg);
    expect(suggestWeight('squat', BAR, tiny)).toBeGreaterThanOrEqual(2.5);
    const deload: SessionLog[] = [strengthLog(1, 2.5, [1], 5), strengthLog(2, 2.5, [1], 5)];
    expect(suggestWeight('squat', BAR, deload)).toBe(2.5);
  });
});

const chain: Chain = { id: 'pull', name: 'Pull', movementIds: ['ring-row', 'banded-pull-up', 'pull-up'] };

function feelLogs(feels: Feel[], movementId: string, startAt: number = 1): SessionLog[] {
  return feels.map((feel: Feel, i: number) =>
    session(startAt + i, [{ blockIndex: 0, kind: 'amrap', feel, movementIds: [movementId] }]),
  );
}

describe('suggestLevel', () => {
  test('easy, easy → upp', () => {
    expect(suggestLevel(chain, 0, feelLogs(['easy', 'easy'], 'ring-row'))).toEqual({ level: 1, change: 'up' });
  });

  test('ok, ok, ok → upp', () => {
    expect(suggestLevel(chain, 0, feelLogs(['ok', 'ok', 'ok'], 'ring-row'))).toEqual({ level: 1, change: 'up' });
  });

  test('ok, ok → stanna', () => {
    expect(suggestLevel(chain, 1, feelLogs(['ok', 'ok'], 'banded-pull-up'))).toEqual({ level: 1, change: 'stay' });
  });

  test('ok, ok, hard → stanna', () => {
    expect(suggestLevel(chain, 1, feelLogs(['ok', 'ok', 'hard'], 'banded-pull-up'))).toEqual({
      level: 1,
      change: 'stay',
    });
  });

  test('hard, hard → ner', () => {
    expect(suggestLevel(chain, 1, feelLogs(['hard', 'hard'], 'banded-pull-up'))).toEqual({
      level: 0,
      change: 'down',
    });
  });

  test('ingen historik → stanna', () => {
    expect(suggestLevel(chain, 1, [])).toEqual({ level: 1, change: 'stay' });
  });

  test('redan högst och easy, easy → stay på samma nivå', () => {
    expect(suggestLevel(chain, 2, feelLogs(['easy', 'easy'], 'pull-up'))).toEqual({ level: 2, change: 'stay' });
  });

  test('redan lägst och hard, hard → stay på samma nivå', () => {
    expect(suggestLevel(chain, 0, feelLogs(['hard', 'hard'], 'ring-row'))).toEqual({ level: 0, change: 'stay' });
  });

  test('känsla från annan nivå i kedjan räknas inte', () => {
    const logs: SessionLog[] = [
      ...feelLogs(['easy', 'easy'], 'ring-row', 1),
      ...feelLogs(['ok'], 'banded-pull-up', 10),
    ];
    expect(suggestLevel(chain, 1, logs)).toEqual({ level: 1, change: 'stay' });
  });

  test('nivåbyte nollställer följden', () => {
    const base: SessionLog[] = [
      ...feelLogs(['easy', 'easy'], 'ring-row', 1),
      ...feelLogs(['hard', 'hard'], 'banded-pull-up', 10),
    ];
    expect(suggestLevel(chain, 0, base)).toEqual({ level: 0, change: 'stay' });
    const oneMore: SessionLog[] = [...base, ...feelLogs(['easy'], 'ring-row', 20)];
    expect(suggestLevel(chain, 0, oneMore)).toEqual({ level: 0, change: 'stay' });
    const twoMore: SessionLog[] = [...base, ...feelLogs(['easy', 'easy'], 'ring-row', 20)];
    expect(suggestLevel(chain, 0, twoMore)).toEqual({ level: 1, change: 'up' });
  });

  test('tom kedja → nivå 0, stay', () => {
    const empty: Chain = { id: 'none', name: 'None', movementIds: [] };
    expect(suggestLevel(empty, 3, [])).toEqual({ level: 0, change: 'stay' });
    expect(suggestLevel(empty, 0, feelLogs(['easy', 'easy'], 'ring-row'))).toEqual({ level: 0, change: 'stay' });
  });

  test('icke-finit eller icke-heltal nivå behandlas som 0', () => {
    expect(suggestLevel(chain, Number.NaN, [])).toEqual({ level: 0, change: 'stay' });
    expect(suggestLevel(chain, Number.POSITIVE_INFINITY, [])).toEqual({ level: 0, change: 'stay' });
    expect(suggestLevel(chain, 1.5, [])).toEqual({ level: 0, change: 'stay' });
    expect(suggestLevel(chain, Number.NaN, feelLogs(['easy', 'easy'], 'ring-row'))).toEqual({
      level: 1,
      change: 'up',
    });
  });

  test('två hard sist går före easy-regeln och tre-utan-hard', () => {
    expect(suggestLevel(chain, 1, feelLogs(['easy', 'easy', 'hard', 'hard'], 'banded-pull-up'))).toEqual({
      level: 0,
      change: 'down',
    });
  });

  test('block av vilken sort som helst räknas', () => {
    const strength: BlockLog = { ...strengthBlock(40, [5], 5, false, 'ring-row'), feel: 'easy' };
    const logs: SessionLog[] = [session(1, [strength]), session(2, [{ ...strength, feel: 'easy' }])];
    expect(suggestLevel(chain, 0, logs)).toEqual({ level: 1, change: 'up' });
  });

  test('nivå utanför intervallet kläms', () => {
    expect(suggestLevel(chain, 9, [])).toEqual({ level: 2, change: 'stay' });
    expect(suggestLevel(chain, -3, [])).toEqual({ level: 0, change: 'stay' });
    expect(suggestLevel(chain, 9, feelLogs(['hard', 'hard'], 'pull-up'))).toEqual({ level: 1, change: 'down' });
  });

  test('osorterad indata ger samma resultat som sorterad', () => {
    const sorted: SessionLog[] = feelLogs(['hard', 'ok', 'easy', 'easy'], 'ring-row');
    const shuffled: SessionLog[] = reorder(sorted, [2, 0, 3, 1]);
    expect(suggestLevel(chain, 0, shuffled)).toEqual(suggestLevel(chain, 0, sorted));
    expect(suggestLevel(chain, 0, shuffled)).toEqual({ level: 1, change: 'up' });
  });

  test('muterar inte indata', () => {
    const logs: SessionLog[] = [...feelLogs(['easy', 'easy'], 'ring-row')].reverse();
    const snapshot: string = JSON.stringify(logs);
    suggestLevel(chain, 0, logs);
    expect(JSON.stringify(logs)).toBe(snapshot);
  });
});
