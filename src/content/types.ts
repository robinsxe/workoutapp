export type Vec = [number, number];
export interface FarSide { ankle?: Vec; foot?: number; hand?: Vec }
export interface Pose { hip: Vec; hand: Vec; ankle: Vec; lean: number; head: number; foot: number; far?: FarSide; ball?: Vec }
export interface Keyframe { dur: number; ease?: 'in' | 'out' | 'linear'; pose: Pose }
export type Prop =
  | { kind: 'rings'; at: Vec }
  | { kind: 'bar'; at: Vec; band?: boolean }
  | { kind: 'box'; x: number; width: number; height: number }
  | { kind: 'wall'; x: number; target: number }
  | { kind: 'rower'; seat: number; flywheel: Vec }
  | { kind: 'bike'; crank: Vec }
  | { kind: 'rope'; turns: 1 | 2; under?: number }
  | { kind: 'barbell'; on?: 'hands' | 'back' }
  | { kind: 'kettlebell'; on?: 'hands' | 'chest' }
  | { kind: 'dumbbell' }
  | { kind: 'ball' };
export interface Load { stepKg: number; minKg: number; wodKg?: [number, number]; pair?: boolean }
export interface Movement {
  id: string;
  name: string;
  load: Load | null;
  repFactor?: number;
  elbow: 1 | -1;
  frames: Keyframe[];
  props?: Prop[];
  cue: string;
  scalingNote: string;
}
export interface Chain { id: string; name: string; movementIds: string[] }

export type Unit = 'reps' | 'm' | 'kcal' | 's';
export interface WorkItem { chainId: string; reps?: number; unit?: Unit }
export type Block =
  | { kind: 'warmup'; items: { movementId: string; text: string }[] }
  | { kind: 'strength'; movementId: string; sets: number; reps: number; restSec: number; calibrate: boolean }
  | { kind: 'amrap'; minutes: number; items: WorkItem[] }
  | { kind: 'fortime'; rounds: number; capMinutes: number; items: WorkItem[] }
  | { kind: 'emom'; minutes: number; items: WorkItem[] }
  | { kind: 'interval'; workSec: number; restSec: number; rounds: number; items: WorkItem[] };
export interface Session {
  id: string;
  week: number;
  number: number;
  plannedMinutes: number;
  equipment: string[];
  blocks: Block[];
}
export interface Program { id: string; sessionIds: string[] }
export interface Content { movements: Movement[]; chains: Chain[]; sessions: Session[]; program: Program }
