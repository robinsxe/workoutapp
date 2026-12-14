export type Vec = [number, number];
export interface Pose { hip: Vec; hand: Vec; ankle: Vec; lean: number; head: number; foot: number }
export interface Keyframe { dur: number; ease?: 'in' | 'out'; cue: string; pose: Pose }
export interface Prop { kind: 'rings'; at: Vec }
export interface Movement {
  id: string;
  name: string;
  loaded: boolean;
  elbow: 1 | -1;
  frames: Keyframe[];
  props?: Prop[];
  scalingNote: string;
}
export interface Chain { id: string; name: string; movementIds: string[] }

export interface WorkItem { chainId: string; reps: number }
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
