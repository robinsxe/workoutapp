import type { Block, WorkItem } from '../types';

export const EQ = {
  bar: 'Skivstång med viktskivor och lås',
  rack: 'Rack med stången i axelhöjd',
  kettlebell: 'Kettlebell',
  dumbbells: 'Två hantlar',
  rings: 'Ringar i riggen',
  band: 'Gummiband för pull-ups',
  pullUpBar: 'Ledig plats vid pull-up-stången',
  box: 'Låda',
  wallBall: 'Wallball och ett ledigt mål på väggen',
  rope: 'Hopprep',
  rower: 'Roddmaskin',
  bike: 'Cykel',
} as const;

export function warmup(...items: [movementId: string, text: string][]): Block {
  return { kind: 'warmup', items: items.map(([movementId, text]: [string, string]) => ({ movementId, text })) };
}

const EARLY_RAMP: string[] = [
  'Tom stång × 5, lugnt och med fokus på positionerna',
  'Halvvägs mellan tom stång och dagens vikt × 3',
  'Nästan dagens vikt × 2',
];
const LATE_RAMP: string[] = ['Cirka 50 % av dagens vikt × 5', 'Cirka 70 % × 3', 'Cirka 85 % × 2'];

export function ramp(movementId: string, first: string, sets: 3 | 4, early: boolean): Block {
  const steps: string[] = early ? EARLY_RAMP : LATE_RAMP;
  const texts: string[] = sets === 4 ? [first, ...steps] : [first, ...steps.slice(1)];
  return { kind: 'warmup', items: texts.map((text: string) => ({ movementId, text })) };
}

export function calibrate(movementId: string, restSec: number): Block {
  return { kind: 'strength', movementId, sets: 5, reps: 5, restSec, calibrate: true };
}

export function lift(movementId: string, sets: number, restSec: number): Block {
  return { kind: 'strength', movementId, sets, reps: 5, restSec, calibrate: false };
}

export function reps(chainId: string, count: number): WorkItem {
  return { chainId, reps: count };
}

export function meters(chainId: string, count: number): WorkItem {
  return { chainId, reps: count, unit: 'm' };
}

export function kcal(chainId: string, count: number): WorkItem {
  return { chainId, reps: count, unit: 'kcal' };
}

export function seconds(chainId: string, count: number): WorkItem {
  return { chainId, reps: count, unit: 's' };
}

export function station(chainId: string): WorkItem {
  return { chainId };
}

export const BENCHMARK: Block = {
  kind: 'amrap',
  minutes: 10,
  items: [meters('row', 200), reps('squat', 10), reps('burpee', 5)],
};
