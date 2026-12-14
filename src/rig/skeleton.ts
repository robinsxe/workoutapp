import type { Keyframe, Pose, Vec } from '../content/types';

export const LEN = { thigh: 45, shin: 45, torso: 55, upper: 30, fore: 28, neck: 6, head: 10, foot: 16.5 } as const;

export interface Skeleton {
  hip: Vec;
  shoulder: Vec;
  head: Vec;
  knee: Vec;
  ankle: Vec;
  toe: Vec;
  elbow: Vec;
  hand: Vec;
}

const DEG: number = Math.PI / 180;

function solveTwoBone(root: Vec, target: Vec, a: number, b: number, sign: 1 | -1): { joint: Vec; end: Vec } {
  const dx: number = target[0] - root[0];
  const dy: number = target[1] - root[1];
  const raw: number = Math.hypot(dx, dy);
  const d: number = Math.min(Math.max(raw, Math.abs(a - b) + 0.01), a + b - 0.01);
  const base: number = Math.atan2(dy, dx);
  const alpha: number = Math.acos((a * a + d * d - b * b) / (2 * a * d));
  const angle: number = base + sign * alpha;
  return {
    joint: [root[0] + a * Math.cos(angle), root[1] + a * Math.sin(angle)],
    end: [root[0] + d * Math.cos(base), root[1] + d * Math.sin(base)],
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function ease(t: number, kind: 'in' | 'out' | undefined): number {
  if (kind === 'in') return t * t;
  if (kind === 'out') return 1 - (1 - t) * (1 - t);
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function blendPose(p: Pose, q: Pose, t: number): Pose {
  return {
    hip: [lerp(p.hip[0], q.hip[0], t), lerp(p.hip[1], q.hip[1], t)],
    hand: [lerp(p.hand[0], q.hand[0], t), lerp(p.hand[1], q.hand[1], t)],
    ankle: [lerp(p.ankle[0], q.ankle[0], t), lerp(p.ankle[1], q.ankle[1], t)],
    lean: lerp(p.lean, q.lean, t),
    head: lerp(p.head, q.head, t),
    foot: lerp(p.foot, q.foot, t),
  };
}

export function poseAt(frames: Keyframe[], seconds: number): { pose: Pose; cue: string } {
  const total: number = frames.reduce((sum: number, f: Keyframe) => sum + f.dur, 0);
  let t: number = seconds % total;
  let index = 0;
  while (index < frames.length - 1 && t > (frames[index]?.dur ?? 0)) {
    t -= frames[index]?.dur ?? 0;
    index++;
  }
  const previous: Keyframe | undefined = frames[(index - 1 + frames.length) % frames.length];
  const current: Keyframe | undefined = frames[index];
  if (!previous || !current) throw new Error('poseAt requires at least one keyframe');
  return { pose: blendPose(previous.pose, current.pose, ease(t / current.dur, current.ease)), cue: current.cue };
}

export function solveSkeleton(pose: Pose, elbow: 1 | -1): Skeleton {
  const lean: number = pose.lean * DEG;
  const shoulder: Vec = [pose.hip[0] + LEN.torso * Math.sin(lean), pose.hip[1] + LEN.torso * Math.cos(lean)];
  const headDir: number = (pose.lean + pose.head) * DEG;
  const headDist: number = LEN.neck + LEN.head;
  const head: Vec = [shoulder[0] + headDist * Math.sin(headDir), shoulder[1] + headDist * Math.cos(headDir)];
  const leg = solveTwoBone(pose.hip, pose.ankle, LEN.thigh, LEN.shin, 1);
  const arm = solveTwoBone(shoulder, pose.hand, LEN.upper, LEN.fore, elbow);
  const footDir: number = (pose.foot - 14) * DEG;
  const toe: Vec = [leg.end[0] + LEN.foot * Math.cos(footDir), leg.end[1] + LEN.foot * Math.sin(footDir)];
  return { hip: pose.hip, shoulder, head, knee: leg.joint, ankle: leg.end, toe, elbow: arm.joint, hand: arm.end };
}
