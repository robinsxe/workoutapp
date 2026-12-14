import { chains, movements } from './movements';
import type { Content, Session } from './types';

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
        items: [
          { chainId: 'burpee', reps: 1 },
          { chainId: 'pull', reps: 1 },
        ],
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
