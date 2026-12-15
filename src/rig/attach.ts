import type { Pose, Prop, Vec } from '../content/types';
import { add, direction, LEN, reachedHand, shoulderOf, DEG } from './geometry';
import type { Skeleton } from './skeleton';

export const SIZE = { plate: 22.5, dumbbell: 8, bell: 10, bellHandle: 5, ball: 16, ropeWidth: 48, ropeHeight: 106 } as const;

const FLOOR_SURFACE = -3;

type RopeProp = Extract<Prop, { kind: 'rope' }>;

export function heldBall(pose: Pose): Vec {
  const hand: Vec = reachedHand(pose);
  return add(hand, direction(shoulderOf(pose), hand), SIZE.ball * 0.8);
}

export function backBar(pose: Pose): Vec {
  const lean: number = pose.lean * DEG;
  const along: Vec = [Math.sin(lean), Math.cos(lean)];
  const back: Vec = [-Math.cos(lean), Math.sin(lean)];
  return add(add(pose.hip, along, LEN.torso - 6), back, 7);
}

export function withGrip(pose: Pose, props: Prop[] | undefined): Pose {
  const onBack: boolean = (props ?? []).some((p: Prop) => p.kind === 'barbell' && p.on === 'back');
  if (!onBack) return pose;
  const bar: Vec = backBar(pose);
  return { ...pose, hand: bar, far: { ...pose.far, hand: bar } };
}

export function bellAt(s: Skeleton, on: 'hands' | 'chest'): { handle: Vec; body: Vec } {
  if (on === 'chest') return { handle: add(s.hand, [0, 2]), body: add(s.hand, [1, -SIZE.bell - 1]) };
  const dir: Vec = direction(s.shoulder, s.hand);
  return { handle: add(s.hand, dir, SIZE.bellHandle - 1), body: add(s.hand, dir, SIZE.bellHandle * 2 + SIZE.bell - 4) };
}

export function ropeApex(s: Skeleton, rope: RopeProp, seconds: number, loopSeconds: number): Vec {
  const phase: number = ((((seconds - (rope.under ?? 0)) % loopSeconds) + loopSeconds) % loopSeconds) / loopSeconds;
  const angle: number = 2 * Math.PI * rope.turns * phase;
  return [s.hip[0] - SIZE.ropeWidth * Math.sin(angle), Math.max(s.hand[1] - SIZE.ropeHeight * Math.cos(angle), FLOOR_SURFACE)];
}

export function pedalAt(ankle: Vec, toe: Vec): Vec {
  return [(ankle[0] + toe[0]) / 2, (ankle[1] + toe[1]) / 2 - 3];
}
