import { expect, test } from 'vitest';
import { estimateMinutes } from '../src/content/estimate';
import type { Block, Session } from '../src/content/types';

function session(blocks: Block[]): Session {
  return { id: 'x', week: 1, number: 1, plannedMinutes: 50, equipment: [], blocks };
}

const warmup: Block = {
  kind: 'warmup',
  items: [1, 2, 3, 4, 5].map((n: number) => ({ movementId: 'air-squat', text: `${String(n)}` })),
};

test('förberedelse plus uppvärmning utan loggning', () => expect(estimateMinutes(session([warmup]))).toBeCloseTo(4 + 6));

test('styrkeset med vila mellan men inte efter sista setet, plus loggning och byte', () =>
  expect(
    estimateMinutes(session([warmup, { kind: 'strength', movementId: 'm', sets: 3, reps: 5, restSec: 120, calibrate: false }])),
  ).toBeCloseTo(4 + 6 + 1.5 + (3 * 40 + 2 * 120) / 60 + 1));

test('startmätning lägger 40 s per set för att lasta', () =>
  expect(
    estimateMinutes(session([{ kind: 'strength', movementId: 'm', sets: 5, reps: 5, restSec: 90, calibrate: true }])),
  ).toBeCloseTo(4 + (5 * 80 + 4 * 90) / 60 + 1));

test('amrap och emom tar hela tiden plus nedräkning', () => {
  expect(estimateMinutes(session([{ kind: 'amrap', minutes: 10, items: [] }]))).toBeCloseTo(4 + 10 + 10 / 60 + 1);
  expect(estimateMinutes(session([{ kind: 'emom', minutes: 12, items: [] }]))).toBeCloseTo(4 + 12 + 10 / 60 + 1);
});

test('for time räknas som 80 procent av maxtiden', () =>
  expect(estimateMinutes(session([{ kind: 'fortime', rounds: 3, capMinutes: 10, items: [] }]))).toBeCloseTo(4 + 8 + 10 / 60 + 1));

test('intervall räknar arbete och vila i alla rundor', () =>
  expect(
    estimateMinutes(session([{ kind: 'interval', workSec: 20, restSec: 10, rounds: 8, items: [] }])),
  ).toBeCloseTo(4 + 4 + 10 / 60 + 1));

test('byte mellan varje block', () =>
  expect(
    estimateMinutes(session([warmup, warmup, { kind: 'amrap', minutes: 10, items: [] }])),
  ).toBeCloseTo(4 + 6 + 6 + 10 + 10 / 60 + 1 + 2 * 1.5));
