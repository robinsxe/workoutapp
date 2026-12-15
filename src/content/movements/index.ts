import type { Chain, Movement } from '../types';
import { barbellMovements } from './barbell';
import { conditioningMovements } from './conditioning';
import { gymnasticsMovements } from './gymnastics';

export const movements: Movement[] = [...barbellMovements, ...gymnasticsMovements, ...conditioningMovements];

export const chains: Chain[] = [
  { id: 'squat', name: 'Knäböj', movementIds: ['air-squat'] },
  { id: 'goblet-squat', name: 'Goblet squat', movementIds: ['goblet-squat'] },
  { id: 'pull', name: 'Drag', movementIds: ['ring-row-high', 'ring-row', 'banded-pull-up', 'strict-pull-up'] },
  { id: 'burpee', name: 'Burpee', movementIds: ['burpee-step', 'burpee'] },
  { id: 'push-up', name: 'Armhävning', movementIds: ['push-up-box', 'push-up'] },
  { id: 'kb-hinge', name: 'Kettlebell', movementIds: ['kb-deadlift', 'kb-swing'] },
  { id: 'thruster', name: 'Thruster', movementIds: ['db-thruster', 'thruster'] },
  { id: 'box', name: 'Låda', movementIds: ['step-up', 'box-jump'] },
  { id: 'lunge', name: 'Utfall', movementIds: ['reverse-lunge', 'walking-lunge'] },
  { id: 'rope', name: 'Hopprep', movementIds: ['single-under', 'double-under'] },
  { id: 'hanging-core', name: 'Hängande mage', movementIds: ['hanging-knee-raise', 'toes-to-bar'] },
  { id: 'wall-ball', name: 'Wall ball', movementIds: ['wall-ball'] },
  { id: 'row', name: 'Rodd', movementIds: ['row-erg'] },
  { id: 'bike', name: 'Cykel', movementIds: ['bike-erg'] },
  { id: 'sit-up', name: 'Sit-up', movementIds: ['sit-up'] },
  { id: 'plank', name: 'Planka', movementIds: ['plank'] },
  { id: 'good-morning', name: 'Good morning', movementIds: ['good-morning'] },
  { id: 'back-squat', name: 'Back squat', movementIds: ['back-squat'] },
  { id: 'front-squat', name: 'Front squat', movementIds: ['front-squat'] },
  { id: 'deadlift', name: 'Deadlift', movementIds: ['deadlift'] },
  { id: 'strict-press', name: 'Strict press', movementIds: ['strict-press'] },
  { id: 'push-press', name: 'Push press', movementIds: ['push-press'] },
  { id: 'barbell-row', name: 'Barbell row', movementIds: ['barbell-row'] },
];
