import type { Keyframe, Movement, Pose, Vec } from '../types';

const squatTop: Pose = { hip: [0, 92], lean: 3, head: 0, hand: [58, 138], ankle: [0, 4], foot: 0 };
const squatBottom: Pose = { hip: [-26, 40], lean: 38, head: -20, hand: [62, 88], ankle: [0, 4], foot: 0 };

const squatFrames: Keyframe[] = [
  { dur: 1.0, pose: squatTop },
  { dur: 0.4, pose: squatTop },
  { dur: 1.2, pose: squatBottom },
  { dur: 0.25, pose: squatBottom },
];

const gobletTop: Pose = { ...squatTop, hand: [20, 146] };
const gobletBottom: Pose = { ...squatBottom, hand: [21, 75] };

const gobletFrames: Keyframe[] = [
  { dur: 1.0, pose: gobletTop },
  { dur: 0.4, pose: gobletTop },
  { dur: 1.2, pose: gobletBottom },
  { dur: 0.25, pose: gobletBottom },
];

const kbDeadliftTop: Pose = { hip: [0, 92], lean: 0, head: 0, hand: [8, 89.3], ankle: [0, 4], foot: 0 };
const kbDeadliftBottom: Pose = { hip: [-34, 55.5], lean: 64, head: -10, hand: [12, 22], ankle: [0, 4], foot: 0 };

const swingFloat: Pose = { hip: [0, 92], lean: -3, head: 0, hand: [53.9, 137], ankle: [0, 4], foot: 0 };
const swingArc: Pose = { ...swingFloat, lean: 0, hand: [38, 103.7] };
const swingHips: Pose = { ...swingFloat, lean: 0, hand: [12.3, 90.6] };
const swingBack: Pose = { hip: [-34, 66], lean: 60, head: -10, hand: [-17, 45], ankle: [0, 4], foot: 0 };

const wallBallBottom: Pose = { ...squatBottom, hand: [21, 78] };
const wallBallStand: Pose = { ...squatTop, lean: 0, hand: [16, 140] };
const wallBallOverhead: Pose = { ...squatTop, hand: [36, 194.5] };

const BOX_X = 25;
const BOX_TOP = 49;
const onBox: Vec = [33, BOX_TOP];

const floorStand: Pose = { hip: [-4, 92], lean: 2, head: 0, hand: [0, 91], ankle: [-4, 4], foot: 0 };
const nearKneeUp: Pose = {
  hip: [0, 92], lean: 6, head: 0, hand: [7, 90], ankle: [10, 58], foot: -40,
  far: { ankle: [-4, 4], foot: 0 },
};
const nearFootOnBox: Pose = {
  hip: [6, 90], lean: 14, head: 0, hand: [22, 87], ankle: onBox, foot: 0,
  far: { ankle: [-4, 4], foot: 0 },
};
const farKneeUp: Pose = {
  hip: [25, 116], lean: 12, head: 0, hand: [40, 113], ankle: onBox, foot: 0,
  far: { ankle: [4, 68], foot: -50 },
};
const boxStand: Pose = { hip: [33, 136], lean: 0, head: 0, hand: [36, 134], ankle: onBox, foot: 0 };

const jumpLoad: Pose = { hip: [-26, 64], lean: 40, head: -15, hand: [-36, 82], ankle: [-4, 4], foot: 0 };
const jumpFlight: Pose = { hip: [14, 122], lean: 18, head: -5, hand: [60, 162], ankle: [6, 72], foot: -25 };
const jumpLanding: Pose = { hip: [11, 86], lean: 36, head: -15, hand: [61, 110], ankle: onBox, foot: 0 };

const LUNGE_FRONT: Vec = [16, 4];
const lungeStand: Pose = { hip: [16, 92], lean: 0, head: 0, hand: [19, 90], ankle: LUNGE_FRONT, foot: 0 };
const lungeBottom: Pose = {
  hip: [-20, 50], lean: 4, head: 0, hand: [-14, 48], ankle: LUNGE_FRONT, foot: 0,
  far: { ankle: [-72, 14], foot: -44 },
};
const reverseLungeStep: Pose = {
  hip: [8, 84], lean: 3, head: 0, hand: [12, 82], ankle: LUNGE_FRONT, foot: 0,
  far: { ankle: [-30, 18], foot: -25 },
};
const LUNGE_BACK: Vec = [-79, 4];
const forwardLungeStand: Pose = { hip: [-79, 92], lean: 0, head: 0, hand: [-76, 90], ankle: LUNGE_BACK, foot: 0 };
const forwardLungeStep: Pose = {
  hip: [-50, 86], lean: 3, head: 0, hand: [-46, 84], ankle: [-20, 18], foot: 5,
  far: { ankle: [-76.5, 9.2], foot: -20 },
};

const ropeGround: Pose = { hip: [0, 91], lean: 3, head: 0, hand: [14, 92], ankle: [0, 8], foot: -15 };
const ropePush: Pose = { hip: [0, 94], lean: 2, head: 0, hand: [14, 95], ankle: [0, 10.5], foot: -25 };
const singleUnderAir: Pose = { hip: [0, 103], lean: 2, head: 0, hand: [14, 104], ankle: [0, 18], foot: -25 };
const doubleUnderAir: Pose = { hip: [0, 116], lean: 0, head: 0, hand: [12, 116], ankle: [0, 34], foot: -30 };

const ROW_FEET: { ankle: Vec; foot: number } = { ankle: [50, 20], foot: 60 };
const rowCatch: Pose = { hip: [-5, 38], lean: 25, head: -10, hand: [72, 62], ...ROW_FEET };
const rowLegs: Pose = { hip: [-30, 38], lean: 22, head: -10, hand: [45, 69.4], ...ROW_FEET };
const rowFinish: Pose = { hip: [-36, 38], lean: -25, head: 0, hand: [-36, 71], ...ROW_FEET };
const rowHandsAway: Pose = { hip: [-34, 38], lean: 20, head: -10, hand: [38.5, 69], ...ROW_FEET };

const CRANK: Vec = [20, 30];
const PEDAL_RADIUS = 17;

function pedalAnkle(degrees: number): Vec {
  const a: number = (degrees * Math.PI) / 180;
  return [CRANK[0] + PEDAL_RADIUS * Math.cos(a) - 8, CRANK[1] + PEDAL_RADIUS * Math.sin(a) + 5];
}

const bikeFrames: Keyframe[] = [90, 45, 0, -45, -90, -135, 180, 135].map(
  (degrees: number): Keyframe => ({
    dur: 0.16,
    ease: 'linear',
    pose: {
      hip: [-15, 100], lean: 35, head: -15, hand: [55, 115], ankle: pedalAnkle(degrees), foot: 0,
      far: { ankle: pedalAnkle(degrees + 180), foot: 0 },
    },
  }),
);

export const conditioningMovements: Movement[] = [
  {
    id: 'air-squat',
    name: 'Air squat',
    load: null,
    elbow: -1,
    frames: squatFrames,
    cue: 'Höften bak och ner, höftvecket under knät',
    scalingNote: 'Lättare: sätt dig på en låda. Svårare: lägg en paus på 2 sekunder i botten.',
  },
  {
    id: 'goblet-squat',
    name: 'Goblet squat',
    load: { stepKg: 4, minKg: 8, wodKg: [12, 16] },
    elbow: -1,
    frames: gobletFrames,
    props: [{ kind: 'kettlebell', on: 'chest' }],
    cue: 'Kettlebellen mot bröstet, armbågarna innanför knäna',
    scalingNote: 'Lättare: lägre vikt eller djup till parallellt. Svårare: tyngre kettlebell och paus i botten.',
  },
  {
    id: 'kb-deadlift',
    name: 'Kettlebell-marklyft',
    load: { stepKg: 4, minKg: 8, wodKg: [16, 24] },
    elbow: -1,
    frames: [
      { dur: 1.0, pose: kbDeadliftTop },
      { dur: 0.5, pose: kbDeadliftTop },
      { dur: 1.2, pose: kbDeadliftBottom },
      { dur: 0.3, pose: kbDeadliftBottom },
    ],
    props: [{ kind: 'kettlebell' }],
    cue: 'Skjut höften bakåt, rak rygg, spänn rumpan i toppen',
    scalingNote: 'Lättare: ställ kettlebellen på en viktskiva. Svårare: gå över till kettlebell swing.',
  },
  {
    id: 'kb-swing',
    name: 'Kettlebell swing',
    load: { stepKg: 4, minKg: 8, wodKg: [12, 16] },
    elbow: -1,
    frames: [
      { dur: 0.3, ease: 'out', pose: swingFloat },
      { dur: 0.15, pose: swingFloat },
      { dur: 0.3, ease: 'in', pose: swingArc },
      { dur: 0.15, ease: 'linear', pose: swingHips },
      { dur: 0.3, ease: 'out', pose: swingBack },
      { dur: 0.3, ease: 'in', pose: swingHips },
      { dur: 0.15, ease: 'linear', pose: swingArc },
    ],
    props: [{ kind: 'kettlebell' }],
    cue: 'Kraften kommer från höften, armarna följer bara med',
    scalingNote: 'Lättare: kettlebell-marklyft. Svårare: tyngre kettlebell.',
  },
  {
    id: 'wall-ball',
    name: 'Wall ball',
    load: { stepKg: 1, minKg: 3, wodKg: [6, 9] },
    elbow: -1,
    frames: [
      { dur: 0.7, pose: wallBallBottom },
      { dur: 0.2, pose: wallBallBottom },
      { dur: 0.45, pose: wallBallStand },
      { dur: 0.2, pose: wallBallOverhead },
      { dur: 0.4, pose: { ...wallBallOverhead, ball: [74, 212] } },
      { dur: 0.4, pose: wallBallOverhead },
    ],
    props: [{ kind: 'wall', x: 92, target: 212 }, { kind: 'ball' }],
    cue: 'Full knäböj, kasta när benen är raka',
    scalingNote: 'Lättare: lättare boll eller lägre mål. Svårare: tyngre boll.',
  },
  {
    id: 'step-up',
    name: 'Step-up',
    load: null,
    elbow: -1,
    frames: [
      { dur: 0.45, ease: 'out', pose: floorStand },
      { dur: 0.4, ease: 'in', pose: nearKneeUp },
      { dur: 0.35, ease: 'out', pose: nearFootOnBox },
      { dur: 0.45, ease: 'in', pose: farKneeUp },
      { dur: 0.45, ease: 'out', pose: boxStand },
      { dur: 0.5, ease: 'in', pose: farKneeUp },
      { dur: 0.4, ease: 'out', pose: nearFootOnBox },
      { dur: 0.4, pose: nearKneeUp },
    ],
    props: [{ kind: 'box', x: BOX_X, width: 55, height: 45 }],
    cue: 'Hela foten på lådan, sträck höften i toppen',
    scalingNote: 'Lättare: lägre låda. Svårare: box jump.',
  },
  {
    id: 'box-jump',
    name: 'Box jump',
    load: null,
    elbow: -1,
    frames: [
      { dur: 0.5, pose: jumpLoad },
      { dur: 0.3, ease: 'out', pose: jumpFlight },
      { dur: 0.25, ease: 'in', pose: jumpLanding },
      { dur: 0.6, pose: boxStand },
      { dur: 0.4, pose: boxStand },
      { dur: 0.45, pose: farKneeUp },
      { dur: 0.4, pose: nearFootOnBox },
      { dur: 0.4, pose: nearKneeUp },
    ],
    props: [{ kind: 'box', x: BOX_X, width: 55, height: 45 }],
    cue: 'Landa mjukt med hela foten, kliv ner',
    scalingNote: 'Lättare: lägre låda eller step-up. Svårare: högre låda.',
  },
  {
    id: 'reverse-lunge',
    name: 'Bakåtutfall',
    load: null,
    elbow: -1,
    frames: [
      { dur: 0.5, ease: 'out', pose: lungeStand },
      { dur: 0.4, pose: lungeStand },
      { dur: 0.45, ease: 'in', pose: reverseLungeStep },
      { dur: 0.6, ease: 'out', pose: lungeBottom },
      { dur: 0.3, pose: lungeBottom },
      { dur: 0.6, ease: 'in', pose: reverseLungeStep },
    ],
    cue: 'Långt steg bak, knät mjukt mot golvet',
    scalingNote: 'Lättare: håll i riggen. Svårare: gående utfall.',
  },
  {
    id: 'walking-lunge',
    name: 'Gående utfall',
    load: null,
    elbow: -1,
    frames: [
      { dur: 0.5, ease: 'out', pose: forwardLungeStand },
      { dur: 0.4, pose: forwardLungeStand },
      { dur: 0.45, ease: 'in', pose: forwardLungeStep },
      { dur: 0.6, ease: 'out', pose: lungeBottom },
      { dur: 0.3, pose: lungeBottom },
      { dur: 0.6, ease: 'in', pose: forwardLungeStep },
    ],
    cue: 'Upprätt bål, tryck ifrån med främre hälen',
    scalingNote: 'Lättare: bakåtutfall på stället. Svårare: en hantel i varje hand.',
  },
  {
    id: 'single-under',
    name: 'Single-under',
    load: null,
    elbow: -1,
    frames: [
      { dur: 0.2, pose: ropeGround },
      { dur: 0.15, pose: ropePush },
      { dur: 0.15, ease: 'out', pose: singleUnderAir },
      { dur: 0.15, ease: 'in', pose: ropePush },
    ],
    props: [{ kind: 'rope', turns: 1, under: 0.5 }],
    cue: 'Små hopp, snurra med handlederna',
    scalingNote: 'Lättare: hoppa utan rep. Svårare: double-under.',
  },
  {
    id: 'double-under',
    name: 'Double-under',
    load: null,
    repFactor: 0.5,
    elbow: -1,
    frames: [
      { dur: 0.2, pose: ropeGround },
      { dur: 0.12, pose: ropePush },
      { dur: 0.22, ease: 'out', pose: doubleUnderAir },
      { dur: 0.2, pose: doubleUnderAir },
      { dur: 0.22, ease: 'in', pose: ropePush },
    ],
    props: [{ kind: 'rope', turns: 2, under: 0.4 }],
    cue: 'Högre hopp, snabbare handleder, rak kropp',
    scalingNote: 'Lättare: single-under. Svårare: längre obrutna serier.',
  },
  {
    id: 'row-erg',
    name: 'Rodd',
    load: null,
    elbow: -1,
    frames: [
      { dur: 0.8, pose: rowCatch },
      { dur: 0.15, pose: rowCatch },
      { dur: 0.45, ease: 'in', pose: rowLegs },
      { dur: 0.35, ease: 'out', pose: rowFinish },
      { dur: 0.2, pose: rowFinish },
      { dur: 0.55, pose: rowHandsAway },
    ],
    props: [{ kind: 'rower', seat: 28, flywheel: [88, 38] }],
    cue: 'Ben, bål, armar. Tillbaka i omvänd ordning',
    scalingNote: 'Lättare: lugnare takt. Svårare: hårdare tryck med benen i samma takt.',
  },
  {
    id: 'bike-erg',
    name: 'Cykel',
    load: null,
    elbow: -1,
    frames: bikeFrames,
    props: [{ kind: 'bike', crank: CRANK }],
    cue: 'Jämn takt, avslappnade axlar',
    scalingNote: 'Lättare: lägre motstånd. Svårare: högre takt.',
  },
];
