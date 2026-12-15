import type { Keyframe, Movement, Pose } from '../types';

const backSquatTop: Pose = { hip: [1, 92], lean: 6, head: 0, hand: [0, 0], ankle: [-4, 4], foot: 0 };
const backSquatBottom: Pose = { hip: [-27, 38], lean: 42, head: -30, hand: [0, 0], ankle: [-4, 4], foot: 0 };

const rackStand: Pose = { hip: [-5, 92], lean: 0, head: -5, hand: [5, 154], ankle: [-4, 4], foot: 0 };
const rackBottom: Pose = { hip: [-27, 37], lean: 24, head: -24, hand: [5.4, 94.2], ankle: [-4, 4], foot: 0 };

const pressPassing: Pose = { hip: [-4, 92], lean: -4, head: -22, hand: [5, 176], ankle: [-4, 4], foot: 0 };
const overhead: Pose = { hip: [-3, 92], lean: 0, head: 0, hand: [3, 204], ankle: [-4, 4], foot: 0 };

const dip: Pose = { ...rackStand, hip: [-5, 81], hand: [5, 143] };
const drive: Pose = { hip: [-4, 94], lean: -3, head: -22, hand: [5, 174], ankle: [-2.4, 8], foot: -15 };

const thrusterRise: Pose = { hip: [-4, 88], lean: 0, head: -25, hand: [5, 168], ankle: [-4, 4], foot: 0 };

const pullFloor: Pose = { hip: [-43, 52], lean: 65, head: -15, hand: [4, 18], ankle: [-4, 4], foot: 0 };
const pullKnee: Pose = { hip: [-39.5, 76.7], lean: 63, head: -15, hand: [4, 45], ankle: [-4, 4], foot: 0 };
const pullTop: Pose = { hip: [-2, 92], lean: 0, head: 0, hand: [4, 90], ankle: [-4, 4], foot: 0 };

const rowHang: Pose = { hip: [-40, 78], lean: 62, head: -12, hand: [8, 46.3], ankle: [-4, 4], foot: 0 };
const rowMid: Pose = { ...rowHang, hand: [3, 64] };
const rowTop: Pose = { ...rowHang, hand: [-10.1, 81.4] };

const morningStand: Pose = { hip: [-3, 92], lean: 0, head: 0, hand: [-6, 166], ankle: [-4, 4], foot: 0 };
const morningHalf: Pose = { hip: [-14, 89], lean: 39, head: -5, hand: [30.7, 148.4], ankle: [-4, 4], foot: 0 };
const morningHinge: Pose = { hip: [-24, 86], lean: 78, head: -10, hand: [47.8, 104.3], ankle: [-4, 4], foot: 0 };

const pressFrames: Keyframe[] = [
  { dur: 0.5, ease: 'out', pose: rackStand },
  { dur: 0.4, pose: rackStand },
  { dur: 0.5, ease: 'in', pose: pressPassing },
  { dur: 0.4, ease: 'out', pose: overhead },
  { dur: 0.5, pose: overhead },
  { dur: 0.5, ease: 'in', pose: pressPassing },
];

const thrusterFrames: Keyframe[] = [
  { dur: 0.9, pose: rackBottom },
  { dur: 0.2, pose: rackBottom },
  { dur: 0.6, ease: 'in', pose: thrusterRise },
  { dur: 0.4, ease: 'out', pose: overhead },
  { dur: 0.4, pose: overhead },
  { dur: 0.4, ease: 'in', pose: pressPassing },
  { dur: 0.4, ease: 'out', pose: rackStand },
];

export const barbellMovements: Movement[] = [
  {
    id: 'back-squat',
    name: 'Back squat',
    load: { stepKg: 2.5, minKg: 20 },
    elbow: 1,
    frames: [
      { dur: 1.0, pose: backSquatTop },
      { dur: 0.4, pose: backSquatTop },
      { dur: 1.2, pose: backSquatBottom },
      { dur: 0.3, pose: backSquatBottom },
    ],
    props: [{ kind: 'barbell', on: 'back' }],
    cue: 'Spänn magen, knäna ut, hela foten i golvet',
    scalingNote: 'Lättare: tom stång eller goblet squat. Svårare: 2 sekunders paus i botten.',
  },
  {
    id: 'front-squat',
    name: 'Front squat',
    load: { stepKg: 2.5, minKg: 20 },
    elbow: -1,
    frames: [
      { dur: 1.0, pose: rackStand },
      { dur: 0.4, pose: rackStand },
      { dur: 1.2, pose: rackBottom },
      { dur: 0.3, pose: rackBottom },
    ],
    props: [{ kind: 'barbell' }],
    cue: 'Armbågarna högt, bröstet upp',
    scalingNote: 'Lättare: korsade armar eller goblet squat. Svårare: 2 sekunders paus i botten.',
  },
  {
    id: 'deadlift',
    name: 'Deadlift',
    load: { stepKg: 2.5, minKg: 20 },
    elbow: -1,
    frames: [
      { dur: 0.6, ease: 'out', pose: pullFloor },
      { dur: 0.3, pose: pullFloor },
      { dur: 0.7, ease: 'in', pose: pullKnee },
      { dur: 0.6, ease: 'out', pose: pullTop },
      { dur: 0.4, pose: pullTop },
      { dur: 0.6, ease: 'in', pose: pullKnee },
    ],
    props: [{ kind: 'barbell' }],
    cue: 'Rak rygg, stången nära benen, tryck ifrån golvet',
    scalingNote: 'Lättare: höj stången på viktskivor eller ta kettlebell. Svårare: sänk på 3 sekunder.',
  },
  {
    id: 'strict-press',
    name: 'Strict press',
    load: { stepKg: 2.5, minKg: 20 },
    elbow: -1,
    frames: pressFrames,
    props: [{ kind: 'barbell' }],
    cue: 'Spänn rumpa och mage, huvudet fram när stången passerat',
    scalingNote: 'Lättare: hantlar eller lättare stång. Svårare: 2 sekunders paus över huvudet.',
  },
  {
    id: 'push-press',
    name: 'Push press',
    load: { stepKg: 2.5, minKg: 20 },
    elbow: -1,
    frames: [
      { dur: 0.4, ease: 'out', pose: rackStand },
      { dur: 0.5, pose: dip },
      { dur: 0.25, ease: 'in', pose: drive },
      { dur: 0.35, ease: 'out', pose: overhead },
      { dur: 0.5, pose: overhead },
      { dur: 0.4, ease: 'in', pose: pressPassing },
      { dur: 0.4, pose: rackStand },
    ],
    props: [{ kind: 'barbell' }],
    cue: 'Kort knäböj rakt ner, sträck benen först och pressa sedan',
    scalingNote: 'Lättare: lättare stång eller hantlar. Svårare: sänk kontrollerat på 2 sekunder.',
  },
  {
    id: 'barbell-row',
    name: 'Barbell row',
    load: { stepKg: 2.5, minKg: 20 },
    elbow: -1,
    frames: [
      { dur: 0.45, ease: 'out', pose: rowHang },
      { dur: 0.4, pose: rowHang },
      { dur: 0.35, ease: 'in', pose: rowMid },
      { dur: 0.35, ease: 'out', pose: rowTop },
      { dur: 0.4, pose: rowTop },
      { dur: 0.45, ease: 'in', pose: rowMid },
    ],
    props: [{ kind: 'barbell' }],
    cue: 'Fällt och stilla i höften, dra stången mot magen',
    scalingNote: 'Lättare: hantlar eller ring row. Svårare: 1 sekunds paus mot magen.',
  },
  {
    id: 'db-thruster',
    name: 'Thruster (hantlar)',
    load: { stepKg: 2.5, minKg: 2.5, wodKg: [7.5, 10], pair: true },
    elbow: -1,
    frames: thrusterFrames,
    props: [{ kind: 'dumbbell' }],
    cue: 'Upp ur knäböjen och pressa i samma rörelse',
    scalingNote: 'Lättare: lättare hantlar. Svårare: gå över till thruster med skivstång.',
  },
  {
    id: 'thruster',
    name: 'Thruster',
    load: { stepKg: 2.5, minKg: 20, wodKg: [20, 30] },
    elbow: -1,
    frames: thrusterFrames,
    props: [{ kind: 'barbell' }],
    cue: 'Upp ur knäböjen och pressa i samma rörelse',
    scalingNote: 'Lättare: gå tillbaka till hantlar. Svårare: tyngre stång.',
  },
  {
    id: 'good-morning',
    name: 'Good morning',
    load: null,
    elbow: 1,
    frames: [
      { dur: 0.6, ease: 'out', pose: morningStand },
      { dur: 0.4, pose: morningStand },
      { dur: 0.6, ease: 'in', pose: morningHalf },
      { dur: 0.6, ease: 'out', pose: morningHinge },
      { dur: 0.4, pose: morningHinge },
      { dur: 0.6, ease: 'in', pose: morningHalf },
    ],
    cue: 'Skjut höften bakåt, rak rygg, mjuka knän',
    scalingNote: 'Lättare: händerna på höften. Svårare: tom stång på ryggen.',
  },
];
