import type { Keyframe, Movement, Pose, Prop } from '../types';

const standPose: Pose = { hip: [0, 92], lean: 3, head: 0, hand: [5, 90], ankle: [0, 4], foot: 0 };
const rowBottom: Pose = { hip: [-10.4, 60], lean: -51.5, head: 0, hand: [1.6, 112.5], ankle: [60, 4], foot: 75 };
const rowMid: Pose = { hip: [0.1, 71.1], lean: -41.75, head: 0, hand: [1.6, 112.5], ankle: [60, 4], foot: 75 };
const rowTop: Pose = { hip: [12.3, 80.3], lean: -32, head: 0, hand: [1.6, 112.5], ankle: [60, 4], foot: 75 };
const crouchPose: Pose = { hip: [-15, 38], lean: 70, head: -35, hand: [42, 3], ankle: [0, 4], foot: 0 };
const plankPose: Pose = { hip: [-10, 42], lean: 72, head: -15, hand: [42, 3], ankle: [-95, 15], foot: -76 };

const ringRowFrames: Keyframe[] = [
  { dur: 0.6, ease: 'in', pose: rowMid },
  { dur: 0.6, ease: 'out', pose: rowBottom },
  { dur: 0.3, pose: rowBottom },
  { dur: 0.45, ease: 'in', pose: rowMid },
  { dur: 0.45, ease: 'out', pose: rowTop },
  { dur: 0.3, pose: rowTop },
];

const burpeeFrames: Keyframe[] = [
  { dur: 0.35, pose: standPose },
  { dur: 0.3, pose: standPose },
  { dur: 0.5, pose: crouchPose },
  { dur: 0.35, pose: plankPose },
  { dur: 0.5, pose: { hip: [-5, 16], lean: 92, head: -25, hand: [42, 3], ankle: [-95, 15], foot: -76 } },
  { dur: 0.5, pose: plankPose },
  { dur: 0.35, pose: crouchPose },
  { dur: 0.45, pose: { hip: [0, 118], lean: 0, head: 0, hand: [2, 230.5], ankle: [0, 29], foot: -45 } },
];

const ringProps: Prop[] = [{ kind: 'rings', at: [1.6, 112.5] }];

export const gymnasticsMovements: Movement[] = [
  {
    id: 'ring-row-high',
    name: 'Ring row (hög)',
    load: null,
    elbow: -1,
    frames: ringRowFrames,
    props: ringProps,
    cue: 'Spänd kropp, dra bröstet till ringarna',
    scalingNote: 'Lättare: ställ dig mer upprätt. Svårare: gå över till vanlig ring row.',
  },
  {
    id: 'ring-row',
    name: 'Ring row',
    load: null,
    elbow: -1,
    frames: ringRowFrames,
    props: ringProps,
    cue: 'Spänd kropp, dra bröstet till ringarna',
    scalingNote: 'Lättare: flytta fötterna bakåt så att du står mer upprätt. Svårare: flytta fötterna framåt, mer horisontell kropp.',
  },
  {
    id: 'banded-pull-up',
    name: 'Pull-up med gummiband',
    load: null,
    repFactor: 0.7,
    elbow: 1,
    frames: [],
    cue: 'Börja med skulderbladen, dra hakan över stången',
    scalingNote: 'Lättare: tjockare band. Svårare: tunnare band.',
  },
  {
    id: 'strict-pull-up',
    name: 'Strikt pull-up',
    load: null,
    repFactor: 0.5,
    elbow: 1,
    frames: [],
    cue: 'Börja med skulderbladen, dra hakan över stången',
    scalingNote: 'Lättare: gummiband. Svårare: sänk på 3 sekunder.',
  },
  {
    id: 'push-up-box',
    name: 'Armhävning mot låda',
    load: null,
    elbow: 1,
    frames: [],
    cue: 'Rak kropp, bröstet till lådan',
    scalingNote: 'Lättare: högre låda. Svårare: lägre låda, sedan golvet.',
  },
  {
    id: 'push-up',
    name: 'Armhävning',
    load: null,
    elbow: 1,
    frames: [],
    cue: 'Rak kropp, bröstet till golvet',
    scalingNote: 'Lättare: händerna på en låda. Svårare: 2 sekunders paus i botten.',
  },
  {
    id: 'burpee-step',
    name: 'Burpee (steg)',
    load: null,
    elbow: -1,
    frames: burpeeFrames,
    cue: 'Kliv bak, bröstet i golvet, kliv fram och res dig',
    scalingNote: 'Lättare: händerna på en låda. Svårare: gå över till vanlig burpee.',
  },
  {
    id: 'burpee',
    name: 'Burpee',
    load: null,
    elbow: -1,
    frames: burpeeFrames,
    cue: 'Bröstet i golvet, hoppa fram och sträck upp',
    scalingNote: 'Lättare: kliv bak och hoppa inte upp. Svårare: lägg på ett hopp över en linje.',
  },
  {
    id: 'hanging-knee-raise',
    name: 'Hängande knälyft',
    load: null,
    elbow: 1,
    frames: [],
    cue: 'Dra knäna mot bröstet utan att gunga',
    scalingNote: 'Lättare: lyft knäna till höfthöjd. Svårare: raka ben.',
  },
  {
    id: 'toes-to-bar',
    name: 'Toes-to-bar',
    load: null,
    repFactor: 0.6,
    elbow: 1,
    frames: [],
    cue: 'Tryck ner stången, tårna hela vägen upp',
    scalingNote: 'Lättare: hängande knälyft. Svårare: raka ben hela vägen.',
  },
  {
    id: 'sit-up',
    name: 'Sit-up',
    load: null,
    elbow: 1,
    frames: [],
    cue: 'Skulderbladen i golvet, upp till sittande',
    scalingNote: 'Lättare: kortare rörelse. Svårare: håll en viktskiva mot bröstet.',
  },
  {
    id: 'plank',
    name: 'Planka',
    load: null,
    elbow: 1,
    frames: [],
    cue: 'Spänn rumpa och mage, rak linje från huvud till häl',
    scalingNote: 'Lättare: knäna i golvet. Svårare: lyft en fot i taget.',
  },
];
