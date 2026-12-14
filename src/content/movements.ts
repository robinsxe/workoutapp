import type { Chain, Keyframe, Movement, Pose, Prop } from './types';

const standPose: Pose = { hip: [0, 92], lean: 3, head: 0, hand: [5, 90], ankle: [0, 4], foot: 0 };
const squatTop: Pose = { hip: [0, 92], lean: 3, head: 0, hand: [58, 138], ankle: [0, 4], foot: 0 };
const squatBottom: Pose = { hip: [-26, 40], lean: 38, head: -20, hand: [62, 88], ankle: [0, 4], foot: 0 };
const rowBottom: Pose = { hip: [-10.4, 60], lean: -51.5, head: 0, hand: [1.6, 112.5], ankle: [60, 4], foot: 75 };
const rowMid: Pose = { hip: [0.1, 71.1], lean: -41.75, head: 0, hand: [1.6, 112.5], ankle: [60, 4], foot: 75 };
const rowTop: Pose = { hip: [12.3, 80.3], lean: -32, head: 0, hand: [1.6, 112.5], ankle: [60, 4], foot: 75 };
const crouchPose: Pose = { hip: [-15, 38], lean: 70, head: -35, hand: [42, 3], ankle: [0, 4], foot: 0 };
const plankPose: Pose = { hip: [-10, 42], lean: 72, head: -15, hand: [42, 3], ankle: [-95, 15], foot: -76 };

const squatFrames: Keyframe[] = [
  { dur: 1.0, cue: 'Stå högt', pose: squatTop },
  { dur: 0.4, cue: 'Stå högt', pose: squatTop },
  { dur: 1.2, cue: 'Höften bak och ner', pose: squatBottom },
  { dur: 0.25, cue: 'Höftveck under knä', pose: squatBottom },
];

const ringRowFrames: Keyframe[] = [
  { dur: 0.6, ease: 'in', cue: 'Sänk kontrollerat', pose: rowMid },
  { dur: 0.6, ease: 'out', cue: 'Sänk kontrollerat', pose: rowBottom },
  { dur: 0.3, cue: 'Raka armar, spänd kropp', pose: rowBottom },
  { dur: 0.45, ease: 'in', cue: 'Dra bröstet till ringarna', pose: rowMid },
  { dur: 0.45, ease: 'out', cue: 'Dra bröstet till ringarna', pose: rowTop },
  { dur: 0.3, cue: 'Armbågarna bakåt', pose: rowTop },
];

const burpeeFrames: Keyframe[] = [
  { dur: 0.35, cue: 'Landa mjukt', pose: standPose },
  { dur: 0.3, cue: 'Stå', pose: standPose },
  { dur: 0.5, cue: 'Händerna i golvet', pose: crouchPose },
  { dur: 0.35, cue: 'Hoppa bak', pose: plankPose },
  { dur: 0.5, cue: 'Bröstet i golvet', pose: { hip: [-5, 16], lean: 92, head: -25, hand: [42, 3], ankle: [-95, 15], foot: -76 } },
  { dur: 0.5, cue: 'Tryck upp', pose: plankPose },
  { dur: 0.35, cue: 'Hoppa fram', pose: crouchPose },
  { dur: 0.45, cue: 'Hoppa och sträck upp', pose: { hip: [0, 118], lean: 0, head: 0, hand: [2, 230.5], ankle: [0, 29], foot: -45 } },
];

const ringProps: Prop[] = [{ kind: 'rings', at: [1.6, 112.5] }];

export const movements: Movement[] = [
  {
    id: 'air-squat',
    name: 'Air squat',
    loaded: false,
    elbow: -1,
    frames: squatFrames,
    scalingNote: 'Lättare: sätt dig på en låda. Svårare: lägg en paus på 2 sekunder i botten.',
  },
  {
    id: 'goblet-squat',
    name: 'Goblet squat',
    loaded: true,
    elbow: -1,
    frames: squatFrames,
    scalingNote: 'Lättare: lägre vikt eller djup till parallellt. Svårare: tyngre kettlebell och paus i botten.',
  },
  {
    id: 'ring-row-high',
    name: 'Ring row (hög)',
    loaded: false,
    elbow: -1,
    frames: ringRowFrames,
    props: ringProps,
    scalingNote: 'Lättare: ställ dig mer upprätt. Svårare: gå över till vanlig ring row.',
  },
  {
    id: 'ring-row',
    name: 'Ring row',
    loaded: false,
    elbow: -1,
    frames: ringRowFrames,
    props: ringProps,
    scalingNote: 'Lättare: flytta fötterna närmare ringarna. Svårare: lyft fötterna och kroppen mer horisontell.',
  },
  {
    id: 'burpee-step',
    name: 'Burpee (steg)',
    loaded: false,
    elbow: -1,
    frames: burpeeFrames,
    scalingNote: 'Lättare: kliv bak istället för att hoppa. Svårare: gå över till vanlig burpee.',
  },
  {
    id: 'burpee',
    name: 'Burpee',
    loaded: false,
    elbow: -1,
    frames: burpeeFrames,
    scalingNote: 'Lättare: kliv bak och hoppa inte upp. Svårare: lägg på ett hopp över en linje.',
  },
];

export const chains: Chain[] = [
  { id: 'squat', name: 'Knäböj', movementIds: ['air-squat'] },
  { id: 'goblet-squat', name: 'Goblet squat', movementIds: ['goblet-squat'] },
  { id: 'pull', name: 'Drag', movementIds: ['ring-row-high', 'ring-row'] },
  { id: 'burpee', name: 'Burpee', movementIds: ['burpee-step', 'burpee'] },
];
