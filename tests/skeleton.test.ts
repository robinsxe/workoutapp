import { expect, test } from 'vitest';
import type { Pose, Vec } from '../src/content/types';
import { poseAt, solveSkeleton } from '../src/rig/skeleton';

const stand: Pose = { hip: [0, 92], lean: 0, head: 0, hand: [5, 90], ankle: [0, 4], foot: 0 };

function dist(a: Vec, b: Vec): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

test('lemlängder bevaras', () => {
  const s = solveSkeleton({ ...stand, hip: [-26, 40], lean: 38, hand: [62, 88] }, -1);
  expect(dist(s.hip, s.knee)).toBeCloseTo(45, 3);
  expect(dist(s.knee, s.ankle)).toBeCloseTo(45, 3);
  expect(dist(s.shoulder, s.elbow)).toBeCloseTo(30, 3);
});

test('fotleden hamnar på målet när det går att nå', () =>
  expect(solveSkeleton(stand, -1).ankle).toEqual([expect.closeTo(0, 3), expect.closeTo(4, 3)]));

test('knät böjer framåt', () =>
  expect(solveSkeleton({ ...stand, hip: [-26, 40] }, -1).knee[0]).toBeGreaterThan(0));

test('mål utom räckhåll ger rak lem, inte NaN', () => {
  const s = solveSkeleton({ ...stand, hand: [500, 500] }, -1);
  expect(Number.isFinite(s.hand[0])).toBe(true);
  expect(dist(s.shoulder, s.hand)).toBeLessThanOrEqual(58);
});

test('poseAt loopar och ger rätt cue', () => {
  const frames = [
    { dur: 1, cue: 'a', pose: stand },
    { dur: 1, cue: 'b', pose: { ...stand, hip: [0, 50] as Vec } },
  ];
  expect(poseAt(frames, 1.999).pose.hip[1]).toBeCloseTo(50, 0);
  expect(poseAt(frames, 2.5).cue).toBe('a');
  expect(poseAt(frames, 4.5).pose).toEqual(poseAt(frames, 0.5).pose);
});
