import type { Chain, Content, Keyframe, Load, Movement, Pose, Session } from '../../src/content/types';

const high: Pose = { hip: [0, 92], lean: 3, head: 0, hand: [58, 138], ankle: [0, 4], foot: 0 };
const low: Pose = { hip: [-26, 40], lean: 38, head: -20, hand: [62, 88], ankle: [0, 4], foot: 0 };
const frames: Keyframe[] = [
  { dur: 1, pose: high },
  { dur: 1, pose: low },
];

function movement(id: string, name: string, load: Load | null = null): Movement {
  return { id, name, load, elbow: -1, frames, cue: `${name}: cue`, scalingNote: `${name}: skalning` };
}

const movements: Movement[] = [
  movement('air-squat', 'Air squat'),
  movement('goblet-squat', 'Goblet squat', { stepKg: 4, minKg: 8, wodKg: [12, 16] }),
  movement('ring-row-high', 'Ring row (hög)'),
  movement('ring-row', 'Ring row'),
  movement('burpee-step', 'Burpee (steg)'),
  movement('burpee', 'Burpee'),
];

const chains: Chain[] = [
  { id: 'squat', name: 'Knäböj', movementIds: ['air-squat'] },
  { id: 'goblet-squat', name: 'Goblet squat', movementIds: ['goblet-squat'] },
  { id: 'pull', name: 'Drag', movementIds: ['ring-row-high', 'ring-row'] },
  { id: 'burpee', name: 'Burpee', movementIds: ['burpee-step', 'burpee'] },
];

const sessions: Session[] = [
  {
    id: 's1',
    week: 1,
    number: 1,
    plannedMinutes: 50,
    equipment: ['Kettlebell', 'Ringar'],
    blocks: [
      {
        kind: 'warmup',
        items: [
          { movementId: 'air-squat', text: '10 långsamma knäböj' },
          { movementId: 'ring-row-high', text: '8 lugna ring rows' },
        ],
      },
      { kind: 'strength', movementId: 'goblet-squat', sets: 4, reps: 8, restSec: 90, calibrate: true },
      {
        kind: 'amrap',
        minutes: 10,
        items: [
          { chainId: 'squat', reps: 10 },
          { chainId: 'pull', reps: 6 },
        ],
      },
    ],
  },
  {
    id: 's2',
    week: 1,
    number: 2,
    plannedMinutes: 55,
    equipment: ['Ringar'],
    blocks: [
      {
        kind: 'warmup',
        items: [
          { movementId: 'burpee-step', text: '5 burpees i lugnt tempo' },
          { movementId: 'ring-row', text: '8 lugna ring rows' },
        ],
      },
      {
        kind: 'fortime',
        rounds: 4,
        capMinutes: 15,
        items: [
          { chainId: 'burpee', reps: 8 },
          { chainId: 'pull', reps: 8 },
          { chainId: 'squat', reps: 15 },
        ],
      },
      {
        kind: 'emom',
        minutes: 8,
        items: [
          { chainId: 'pull', reps: 6 },
          { chainId: 'squat', reps: 12 },
        ],
      },
    ],
  },
  {
    id: 's3',
    week: 1,
    number: 3,
    plannedMinutes: 45,
    equipment: ['Kettlebell', 'Ringar'],
    blocks: [
      {
        kind: 'warmup',
        items: [
          { movementId: 'goblet-squat', text: '8 goblet squats med lätt vikt' },
          { movementId: 'air-squat', text: '10 långsamma knäböj' },
        ],
      },
      { kind: 'strength', movementId: 'goblet-squat', sets: 3, reps: 10, restSec: 75, calibrate: false },
      {
        kind: 'interval',
        workSec: 40,
        restSec: 20,
        rounds: 8,
        items: [{ chainId: 'burpee' }, { chainId: 'pull' }],
      },
    ],
  },
];

export const content: Content = {
  movements,
  chains,
  sessions,
  program: { id: 'exempel', sessionIds: ['s1', 's2', 's3'] },
};
