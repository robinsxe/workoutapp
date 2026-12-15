import type { Pose, Vec } from '../content/types';

export const LEN = { thigh: 45, shin: 45, torso: 55, upper: 30, fore: 28, neck: 6, head: 10, foot: 16.5 } as const;

export const DEG: number = Math.PI / 180;

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpVec(a: Vec, b: Vec, t: number): Vec {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
}

export function add(a: Vec, b: Vec, scale = 1): Vec {
  return [a[0] + b[0] * scale, a[1] + b[1] * scale];
}

export function direction(from: Vec, to: Vec): Vec {
  const length: number = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return length < 1e-9 ? [1, 0] : [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
}

export function solveTwoBone(root: Vec, target: Vec, a: number, b: number, sign: 1 | -1): { joint: Vec; end: Vec } {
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

export function shoulderOf(pose: Pose): Vec {
  const lean: number = pose.lean * DEG;
  return [pose.hip[0] + LEN.torso * Math.sin(lean), pose.hip[1] + LEN.torso * Math.cos(lean)];
}

export function reachedHand(pose: Pose): Vec {
  return solveTwoBone(shoulderOf(pose), pose.hand, LEN.upper, LEN.fore, 1).end;
}
