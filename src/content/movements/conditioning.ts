import type { Keyframe, Movement, Pose } from '../types';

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
    frames: [],
    cue: 'Skjut höften bakåt, rak rygg, spänn rumpan i toppen',
    scalingNote: 'Lättare: ställ kettlebellen på en viktskiva. Svårare: gå över till kettlebell swing.',
  },
  {
    id: 'kb-swing',
    name: 'Kettlebell swing',
    load: { stepKg: 4, minKg: 8, wodKg: [12, 16] },
    elbow: -1,
    frames: [],
    cue: 'Kraften kommer från höften, armarna följer bara med',
    scalingNote: 'Lättare: kettlebell-marklyft. Svårare: tyngre kettlebell.',
  },
  {
    id: 'wall-ball',
    name: 'Wall ball',
    load: { stepKg: 1, minKg: 3, wodKg: [6, 9] },
    elbow: -1,
    frames: [],
    cue: 'Full knäböj, kasta när benen är raka',
    scalingNote: 'Lättare: lättare boll eller lägre mål. Svårare: tyngre boll.',
  },
  {
    id: 'step-up',
    name: 'Step-up',
    load: null,
    elbow: -1,
    frames: [],
    cue: 'Hela foten på lådan, sträck höften i toppen',
    scalingNote: 'Lättare: lägre låda. Svårare: box jump.',
  },
  {
    id: 'box-jump',
    name: 'Box jump',
    load: null,
    elbow: -1,
    frames: [],
    cue: 'Landa mjukt med hela foten, kliv ner',
    scalingNote: 'Lättare: lägre låda eller step-up. Svårare: högre låda.',
  },
  {
    id: 'reverse-lunge',
    name: 'Bakåtutfall',
    load: null,
    elbow: -1,
    frames: [],
    cue: 'Långt steg bak, knät mjukt mot golvet',
    scalingNote: 'Lättare: håll i riggen. Svårare: gående utfall.',
  },
  {
    id: 'walking-lunge',
    name: 'Gående utfall',
    load: null,
    elbow: -1,
    frames: [],
    cue: 'Upprätt bål, tryck ifrån med främre hälen',
    scalingNote: 'Lättare: bakåtutfall på stället. Svårare: en hantel i varje hand.',
  },
  {
    id: 'single-under',
    name: 'Single-under',
    load: null,
    elbow: -1,
    frames: [],
    cue: 'Små hopp, snurra med handlederna',
    scalingNote: 'Lättare: hoppa utan rep. Svårare: double-under.',
  },
  {
    id: 'double-under',
    name: 'Double-under',
    load: null,
    repFactor: 0.5,
    elbow: -1,
    frames: [],
    cue: 'Högre hopp, snabbare handleder, rak kropp',
    scalingNote: 'Lättare: single-under. Svårare: längre obrutna serier.',
  },
  {
    id: 'row-erg',
    name: 'Rodd',
    load: null,
    elbow: 1,
    frames: [],
    cue: 'Ben, bål, armar. Tillbaka i omvänd ordning',
    scalingNote: 'Lättare: lugnare takt. Svårare: hårdare tryck med benen i samma takt.',
  },
  {
    id: 'bike-erg',
    name: 'Cykel',
    load: null,
    elbow: 1,
    frames: [],
    cue: 'Jämn takt, avslappnade axlar',
    scalingNote: 'Lättare: lägre motstånd. Svårare: högre takt.',
  },
];
