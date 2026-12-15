import type { FarSide, Keyframe, Pose, Vec } from '../content/types';
import { heldBall } from './attach';
import { DEG, LEN, lerp, lerpVec, shoulderOf, solveTwoBone } from './geometry';

export { LEN } from './geometry';

export interface Limbs {
  knee: Vec;
  ankle: Vec;
  toe: Vec;
  elbow: Vec;
  hand: Vec;
}

export interface Skeleton extends Limbs {
  hip: Vec;
  shoulder: Vec;
  head: Vec;
  far: Limbs;
}

function ease(t: number, kind: Keyframe['ease']): number {
  if (kind === 'linear') return t;
  if (kind === 'in') return t * t;
  if (kind === 'out') return 1 - (1 - t) * (1 - t);
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function blendFar(p: Pose, q: Pose, t: number): Required<FarSide> {
  return {
    ankle: lerpVec(p.far?.ankle ?? p.ankle, q.far?.ankle ?? q.ankle, t),
    foot: lerp(p.far?.foot ?? p.foot, q.far?.foot ?? q.foot, t),
    hand: lerpVec(p.far?.hand ?? p.hand, q.far?.hand ?? q.hand, t),
  };
}

function blendPose(p: Pose, q: Pose, t: number): Pose {
  const pose: Pose = {
    hip: lerpVec(p.hip, q.hip, t),
    hand: lerpVec(p.hand, q.hand, t),
    ankle: lerpVec(p.ankle, q.ankle, t),
    lean: lerp(p.lean, q.lean, t),
    head: lerp(p.head, q.head, t),
    foot: lerp(p.foot, q.foot, t),
  };
  if (p.far !== undefined || q.far !== undefined) pose.far = blendFar(p, q, t);
  if (p.ball !== undefined || q.ball !== undefined) pose.ball = lerpVec(p.ball ?? heldBall(p), q.ball ?? heldBall(q), t);
  return pose;
}

export function loopSeconds(frames: Keyframe[]): number {
  return frames.reduce((sum: number, f: Keyframe) => sum + f.dur, 0);
}

export function poseAt(frames: Keyframe[], seconds: number): Pose {
  let t: number = seconds % loopSeconds(frames);
  let index = 0;
  while (index < frames.length - 1 && t > (frames[index]?.dur ?? 0)) {
    t -= frames[index]?.dur ?? 0;
    index++;
  }
  const previous: Keyframe | undefined = frames[(index - 1 + frames.length) % frames.length];
  const current: Keyframe | undefined = frames[index];
  if (!previous || !current) throw new Error('poseAt requires at least one keyframe');
  return blendPose(previous.pose, current.pose, ease(t / current.dur, current.ease));
}

function solveLimbs(hip: Vec, shoulder: Vec, ankle: Vec, foot: number, hand: Vec, elbow: 1 | -1): Limbs {
  const leg = solveTwoBone(hip, ankle, LEN.thigh, LEN.shin, 1);
  const arm = solveTwoBone(shoulder, hand, LEN.upper, LEN.fore, elbow);
  const footDir: number = (foot - 14) * DEG;
  const toe: Vec = [leg.end[0] + LEN.foot * Math.cos(footDir), leg.end[1] + LEN.foot * Math.sin(footDir)];
  return { knee: leg.joint, ankle: leg.end, toe, elbow: arm.joint, hand: arm.end };
}

export function solveSkeleton(pose: Pose, elbow: 1 | -1): Skeleton {
  const shoulder: Vec = shoulderOf(pose);
  const headDir: number = (pose.lean + pose.head) * DEG;
  const headDist: number = LEN.neck + LEN.head;
  const head: Vec = [shoulder[0] + headDist * Math.sin(headDir), shoulder[1] + headDist * Math.cos(headDir)];
  const near: Limbs = solveLimbs(pose.hip, shoulder, pose.ankle, pose.foot, pose.hand, elbow);
  const far: Limbs =
    pose.far === undefined
      ? { ...near }
      : solveLimbs(
          pose.hip,
          shoulder,
          pose.far.ankle ?? pose.ankle,
          pose.far.foot ?? pose.foot,
          pose.far.hand ?? pose.hand,
          elbow,
        );
  return { hip: pose.hip, shoulder, head, ...near, far };
}
