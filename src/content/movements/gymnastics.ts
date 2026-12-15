import type { Keyframe, Movement, Pose, Prop, Vec } from '../types';

const standPose: Pose = { hip: [0, 92], lean: 3, head: 0, hand: [5, 90], ankle: [0, 4], foot: 0 };
const rowBottom: Pose = { hip: [-10.4, 60], lean: -51.5, head: 0, hand: [1.6, 112.5], ankle: [60, 4], foot: 75 };
const rowMid: Pose = { hip: [0.1, 71.1], lean: -41.75, head: 0, hand: [1.6, 112.5], ankle: [60, 4], foot: 75 };
const rowTop: Pose = { hip: [12.3, 80.3], lean: -32, head: 0, hand: [1.6, 112.5], ankle: [60, 4], foot: 75 };
const crouchPose: Pose = { hip: [-15, 38], lean: 70, head: -35, hand: [42, 3], ankle: [0, 4], foot: 0 };
const plankPose: Pose = { hip: [-9.3, 42], lean: 72, head: -15, hand: [42, 3], ankle: [-95, 15], foot: -76 };

const HIGH_ROW_RINGS: Vec = [1.6, 125];

function highRowPose(degrees: number): Pose {
  const a: number = (degrees * Math.PI) / 180;
  return {
    hip: [25 - 89.9 * Math.sin(a), 4 + 89.9 * Math.cos(a)],
    lean: -degrees, head: 0, hand: HIGH_ROW_RINGS, ankle: [25, 4], foot: 45,
  };
}

const highRowFrames: Keyframe[] = [
  { dur: 0.6, ease: 'in', pose: highRowPose(25) },
  { dur: 0.6, ease: 'out', pose: highRowPose(34) },
  { dur: 0.3, pose: highRowPose(34) },
  { dur: 0.45, ease: 'in', pose: highRowPose(25) },
  { dur: 0.45, ease: 'out', pose: highRowPose(16) },
  { dur: 0.3, pose: highRowPose(16) },
];

const ringRowFrames: Keyframe[] = [
  { dur: 0.6, ease: 'in', pose: rowMid },
  { dur: 0.6, ease: 'out', pose: rowBottom },
  { dur: 0.3, pose: rowBottom },
  { dur: 0.45, ease: 'in', pose: rowMid },
  { dur: 0.45, ease: 'out', pose: rowTop },
  { dur: 0.3, pose: rowTop },
];

const burpeeFloor: Pose = { hip: [-5, 16], lean: 92, head: -25, hand: [42, 3], ankle: [-95, 15], foot: -76 };
const stepBack: Pose = {
  hip: [-14, 40], lean: 72, head: -30, hand: [42, 3], ankle: [0, 4], foot: 0,
  far: { ankle: [-95, 15], foot: -76 },
};
const STEP_FOOT = { ankle: [-50, 28] as Vec, foot: -40 };
const footBack: Pose = { ...stepBack, hip: [-14, 46], lean: 70, far: STEP_FOOT };
const nearFootIn: Pose = { ...stepBack, hip: [-14, 46], lean: 70, ...STEP_FOOT, far: { ankle: [0, 4], foot: 0 } };
const feetBack: Pose = { ...crouchPose, hip: [-14, 46], ...STEP_FOOT };
const stepIn: Pose = { ...stepBack, ankle: [-95, 15], foot: -76, far: { ankle: [0, 4], foot: 0 } };

const burpeeStepFrames: Keyframe[] = [
  { dur: 0.7, pose: standPose },
  { dur: 0.4, pose: standPose },
  { dur: 0.6, pose: crouchPose },
  { dur: 0.25, pose: footBack },
  { dur: 0.25, pose: stepBack },
  { dur: 0.5, pose: plankPose },
  { dur: 0.6, pose: burpeeFloor },
  { dur: 0.6, pose: plankPose },
  { dur: 0.5, pose: stepIn },
  { dur: 0.25, pose: nearFootIn },
  { dur: 0.25, pose: crouchPose },
];

const burpeeFrames: Keyframe[] = [
  { dur: 0.35, pose: standPose },
  { dur: 0.3, pose: standPose },
  { dur: 0.5, pose: crouchPose },
  { dur: 0.17, pose: feetBack },
  { dur: 0.18, pose: plankPose },
  { dur: 0.5, pose: burpeeFloor },
  { dur: 0.5, pose: plankPose },
  { dur: 0.17, pose: feetBack },
  { dur: 0.18, pose: crouchPose },
  { dur: 0.45, pose: { hip: [0, 118], lean: 0, head: 0, hand: [2, 230.5], ankle: [0, 29], foot: -45 } },
];

const ringProps: Prop[] = [{ kind: 'rings', at: [1.6, 112.5] }];

const BAR: Vec = [8, 210];

const deadHang: Pose = { hip: [6, 99], lean: -3, head: 0, hand: BAR, ankle: [-14, 28], foot: -55 };
const scapPull: Pose = { ...deadHang, hip: [6, 102], ankle: [-14, 31] };
const chinOverBar: Pose = { hip: [-2, 153], lean: 2, head: 0, hand: BAR, ankle: [-22, 82], foot: -55 };
const hollowHang: Pose = { ...deadHang, ankle: [14, 22], foot: -20 };

const pullUpFrames: Keyframe[] = [
  { dur: 1.1, pose: deadHang },
  { dur: 0.4, pose: deadHang },
  { dur: 0.3, pose: scapPull },
  { dur: 0.9, pose: chinOverBar },
  { dur: 0.4, pose: chinOverBar },
];

const pushUpTop: Pose = { hip: [-12.2, 43.5], lean: 71.6, head: -5, hand: [40, 3], ankle: [-97.8, 15], foot: -62 };
const pushUpMid: Pose = { ...pushUpTop, hip: [-9, 30.6], lean: 80 };
const pushUpBottom: Pose = { ...pushUpTop, hip: [-7.6, 17.4], lean: 88.5 };

const pushUpFrames: Keyframe[] = [
  { dur: 0.4, ease: 'out', pose: pushUpTop },
  { dur: 0.4, pose: pushUpTop },
  { dur: 0.5, ease: 'in', pose: pushUpMid },
  { dur: 0.5, ease: 'out', pose: pushUpBottom },
  { dur: 0.25, pose: pushUpBottom },
  { dur: 0.4, ease: 'in', pose: pushUpMid },
];

const boxPushUpTop: Pose = { hip: [-7, 71.2], lean: 51.4, head: -5, hand: [36, 48], ankle: [-77.5, 15], foot: -62 };
const boxPushUpMid: Pose = { ...boxPushUpTop, hip: [0.8, 59.8], lean: 60.2 };
const boxPushUpBottom: Pose = { ...boxPushUpTop, hip: [6.7, 47.3], lean: 69 };

const boxPushUpFrames: Keyframe[] = [
  { dur: 0.4, ease: 'out', pose: boxPushUpTop },
  { dur: 0.4, pose: boxPushUpTop },
  { dur: 0.5, ease: 'in', pose: boxPushUpMid },
  { dur: 0.5, ease: 'out', pose: boxPushUpBottom },
  { dur: 0.25, pose: boxPushUpBottom },
  { dur: 0.4, ease: 'in', pose: boxPushUpMid },
];

const kneesUp: Pose = { hip: [12, 100], lean: -12, head: 0, hand: BAR, ankle: [30, 98], foot: -50 };

const kneeRaiseFrames: Keyframe[] = [
  { dur: 0.9, pose: hollowHang },
  { dur: 0.4, pose: hollowHang },
  { dur: 0.9, pose: kneesUp },
  { dur: 0.3, pose: kneesUp },
];

const legsForward: Pose = { hip: [14, 104], lean: -22, head: 0, hand: BAR, ankle: [84, 116], foot: 40 };
const toesAtBar: Pose = { hip: [32, 102], lean: -24.4, head: 0, hand: BAR, ankle: [16.8, 190.7], foot: 114 };

const toesToBarFrames: Keyframe[] = [
  { dur: 0.45, ease: 'out', pose: hollowHang },
  { dur: 0.4, pose: hollowHang },
  { dur: 0.4, ease: 'in', pose: legsForward },
  { dur: 0.4, ease: 'out', pose: toesAtBar },
  { dur: 0.3, pose: toesAtBar },
  { dur: 0.45, ease: 'in', pose: legsForward },
];

const situpLegs = { ankle: [50, 4] as Vec, foot: 0 };
const situpBottom: Pose = { hip: [0, 9], lean: -86, head: 0, hand: [-111.8, 4.8], ...situpLegs };
const situpLow: Pose = { hip: [0, 9], lean: -65, head: 0, hand: [-78.6, 82], ...situpLegs };
const situpHigh: Pose = { hip: [0, 9], lean: -20, head: -10, hand: [9.9, 110.5], ...situpLegs };
const situpTop: Pose = { hip: [0, 9], lean: 25, head: -15, hand: [63.9, 18.2], ...situpLegs };

const situpFrames: Keyframe[] = [
  { dur: 0.6, ease: 'out', pose: situpBottom },
  { dur: 0.3, pose: situpBottom },
  { dur: 0.4, ease: 'in', pose: situpLow },
  { dur: 0.3, ease: 'linear', pose: situpHigh },
  { dur: 0.4, ease: 'out', pose: situpTop },
  { dur: 0.3, pose: situpTop },
  { dur: 0.4, ease: 'in', pose: situpHigh },
  { dur: 0.4, ease: 'linear', pose: situpLow },
];

const forearmPlank: Pose = { hip: [-19.3, 26.2], lean: 82.9, head: -5, hand: [63.3, 3], ankle: [-108.8, 15], foot: -62 };

const plankFrames: Keyframe[] = [
  { dur: 1.5, pose: forearmPlank },
  { dur: 1.5, pose: forearmPlank },
];

export const gymnasticsMovements: Movement[] = [
  {
    id: 'ring-row-high',
    name: 'Ring row (hög)',
    load: null,
    elbow: -1,
    frames: highRowFrames,
    props: [{ kind: 'rings', at: HIGH_ROW_RINGS }],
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
    scalingNote: 'Lättare: stå mer upprätt. Svårare: flytta fram fötterna, mer vågrät kropp.',
  },
  {
    id: 'banded-pull-up',
    name: 'Pull-up med gummiband',
    load: null,
    repFactor: 0.7,
    elbow: -1,
    frames: pullUpFrames,
    props: [{ kind: 'bar', at: BAR, band: true }],
    cue: 'Börja med skulderbladen, dra hakan över stången',
    scalingNote: 'Lättare: tjockare band. Svårare: tunnare band.',
  },
  {
    id: 'strict-pull-up',
    name: 'Strikt pull-up',
    load: null,
    repFactor: 0.5,
    elbow: -1,
    frames: pullUpFrames,
    props: [{ kind: 'bar', at: BAR }],
    cue: 'Börja med skulderbladen, dra hakan över stången',
    scalingNote: 'Lättare: gummiband. Svårare: sänk på 3 sekunder.',
  },
  {
    id: 'push-up-box',
    name: 'Armhävning mot låda',
    load: null,
    elbow: -1,
    frames: boxPushUpFrames,
    props: [{ kind: 'box', x: 28, width: 50, height: 45 }],
    cue: 'Rak kropp, bröstet till lådan',
    scalingNote: 'Lättare: högre låda. Svårare: lägre låda, sedan golvet.',
  },
  {
    id: 'push-up',
    name: 'Armhävning',
    load: null,
    elbow: -1,
    frames: pushUpFrames,
    cue: 'Rak kropp, bröstet till golvet',
    scalingNote: 'Lättare: händerna på en låda. Svårare: 2 sekunders paus i botten.',
  },
  {
    id: 'burpee-step',
    name: 'Burpee (steg)',
    load: null,
    elbow: -1,
    frames: burpeeStepFrames,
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
    frames: kneeRaiseFrames,
    props: [{ kind: 'bar', at: BAR }],
    cue: 'Dra knäna mot bröstet utan att gunga',
    scalingNote: 'Lättare: lyft knäna till höfthöjd. Svårare: raka ben.',
  },
  {
    id: 'toes-to-bar',
    name: 'Toes-to-bar',
    load: null,
    repFactor: 0.6,
    elbow: 1,
    frames: toesToBarFrames,
    props: [{ kind: 'bar', at: BAR }],
    cue: 'Tryck ner stången, tårna hela vägen upp',
    scalingNote: 'Lättare: hängande knälyft. Svårare: raka ben hela vägen.',
  },
  {
    id: 'sit-up',
    name: 'Sit-up',
    load: null,
    elbow: -1,
    frames: situpFrames,
    cue: 'Skulderbladen i golvet, upp till sittande',
    scalingNote: 'Lättare: kortare rörelse. Svårare: håll en viktskiva mot bröstet.',
  },
  {
    id: 'plank',
    name: 'Planka',
    load: null,
    elbow: -1,
    frames: plankFrames,
    cue: 'Spänn rumpa och mage, rak linje huvud till häl',
    scalingNote: 'Lättare: knäna i golvet. Svårare: lyft en fot i taget.',
  },
];
