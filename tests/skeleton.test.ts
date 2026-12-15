import { expect, test } from 'vitest';
import type { Keyframe, Pose, Vec } from '../src/content/types';
import { backBar, bellAt, heldBall, pedalAt, ropeApex, withGrip } from '../src/rig/attach';
import { poseAt, solveSkeleton } from '../src/rig/skeleton';
import type { Skeleton } from '../src/rig/skeleton';
import { FLOOR } from '../src/rig/equipment';
import { movements } from '../src/content/movements';
import { loopSeconds } from '../src/rig/skeleton';

const stand: Pose = { hip: [0, 92], lean: 0, head: 0, hand: [5, 90], ankle: [0, 4], foot: 0 };

function dist(a: Vec, b: Vec): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function finite(v: Vec): boolean {
  return Number.isFinite(v[0]) && Number.isFinite(v[1]);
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

test('poseAt loopar', () => {
  const frames: Keyframe[] = [
    { dur: 1, pose: stand },
    { dur: 1, pose: { ...stand, hip: [0, 50] } },
  ];
  expect(poseAt(frames, 1.999).hip[1]).toBeCloseTo(50, 0);
  expect(poseAt(frames, 2.999).hip[1]).toBeCloseTo(92, 0);
  expect(poseAt(frames, 4.5)).toEqual(poseAt(frames, 0.5));
});

test('linjär ease går med jämn fart', () => {
  const frames: Keyframe[] = [
    { dur: 1, pose: stand },
    { dur: 1, ease: 'linear', pose: { ...stand, hip: [40, 92] } },
  ];
  expect(poseAt(frames, 1.25).hip[0]).toBeCloseTo(10, 6);
});

test('bortre sidan speglar den nära utan override', () => {
  const s: Skeleton = solveSkeleton({ ...stand, hip: [-26, 40], lean: 38, hand: [62, 88] }, -1);
  expect(s.far).toEqual({ knee: s.knee, ankle: s.ankle, toe: s.toe, elbow: s.elbow, hand: s.hand });
});

test('bortre sidan följer sin egen fotled, fot och hand', () => {
  const pose: Pose = { ...stand, hip: [0, 60], far: { ankle: [-55, 15], foot: -60, hand: [-20, 70] } };
  const s: Skeleton = solveSkeleton(pose, -1);
  expect(s.ankle).toEqual([expect.closeTo(0, 3), expect.closeTo(4, 3)]);
  expect(s.far.ankle).toEqual([expect.closeTo(-55, 3), expect.closeTo(15, 3)]);
  expect(s.far.hand).toEqual([expect.closeTo(-20, 3), expect.closeTo(70, 3)]);
  expect(dist(s.hip, s.far.knee)).toBeCloseTo(45, 3);
  expect(Math.atan2(s.far.toe[1] - s.far.ankle[1], s.far.toe[0] - s.far.ankle[0]) * (180 / Math.PI)).toBeCloseTo(-74, 3);
  expect(s.far.elbow).not.toEqual(s.elbow);
});

test('bortre sidan faller tillbaka på den nära per fält', () => {
  const s: Skeleton = solveSkeleton({ ...stand, far: { hand: [-20, 70] } }, -1);
  expect(s.far.ankle).toEqual(s.ankle);
  expect(s.far.toe).toEqual(s.toe);
  expect(s.far.hand).not.toEqual(s.hand);
});

test('bortre sidan interpoleras mot den nära när bara ena posen har override', () => {
  const frames: Keyframe[] = [
    { dur: 1, pose: stand },
    { dur: 1, ease: 'linear', pose: { ...stand, ankle: [10, 4], far: { ankle: [-50, 4], foot: 40 } } },
  ];
  const mid: Pose = poseAt(frames, 1.5);
  expect(mid.ankle).toEqual([expect.closeTo(5, 6), expect.closeTo(4, 6)]);
  expect(mid.far?.ankle).toEqual([expect.closeTo(-25, 6), expect.closeTo(4, 6)]);
  expect(mid.far?.foot).toBeCloseTo(20, 6);
  expect(mid.far?.hand).toEqual([expect.closeTo(5, 6), expect.closeTo(90, 6)]);
  const back: Pose = poseAt(frames, 2.25);
  expect(back.far?.ankle).toEqual([expect.closeTo(-43.75, 6), expect.closeTo(4, 6)]);
});

test('bortre sidan finns inte i posen när ingen nyckelpose har den', () =>
  expect(poseAt([{ dur: 1, pose: stand }, { dur: 1, pose: { ...stand, hip: [0, 50] } }], 1.5).far).toBeUndefined());

test('bollen ligger i händerna utan egen position', () => {
  const s: Skeleton = solveSkeleton(stand, -1);
  const ball: Vec = heldBall(stand);
  expect(dist(ball, s.hand)).toBeGreaterThan(5);
  expect(dist(ball, s.hand)).toBeLessThan(20);
  expect(dist(ball, s.shoulder)).toBeGreaterThan(dist(s.hand, s.shoulder));
});

test('bollens position interpoleras från händerna till fri flykt', () => {
  const flight: Vec = [60, 220];
  const frames: Keyframe[] = [
    { dur: 1, pose: stand },
    { dur: 1, ease: 'linear', pose: { ...stand, ball: flight } },
    { dur: 1, ease: 'linear', pose: { ...stand, ball: [70, 230] } },
  ];
  const held: Vec = heldBall(stand);
  expect(poseAt(frames, 1.5).ball).toEqual([
    expect.closeTo((held[0] + flight[0]) / 2, 6),
    expect.closeTo((held[1] + flight[1]) / 2, 6),
  ]);
  expect(poseAt(frames, 2.5).ball).toEqual([expect.closeTo(65, 6), expect.closeTo(225, 6)]);
  expect(poseAt(frames, 3.5).ball).toEqual([
    expect.closeTo((70 + held[0]) / 2, 6),
    expect.closeTo((230 + held[1]) / 2, 6),
  ]);
});

test('bollen saknar position när ingen nyckelpose har den', () =>
  expect(poseAt([{ dur: 1, pose: stand }, { dur: 1, pose: stand }], 1.5).ball).toBeUndefined());

test('skivstång på ryggen ligger bakom övre ryggen och händerna greppar den', () => {
  for (const lean of [0, 40]) {
    const pose: Pose = withGrip({ ...stand, lean, hand: [60, 60] }, [{ kind: 'barbell', on: 'back' }]);
    const s: Skeleton = solveSkeleton(pose, 1);
    const bar: Vec = backBar(pose);
    expect(dist(bar, s.shoulder)).toBeLessThan(12);
    const forward: Vec = [Math.cos(lean * (Math.PI / 180)), -Math.sin(lean * (Math.PI / 180))];
    expect((bar[0] - s.shoulder[0]) * forward[0] + (bar[1] - s.shoulder[1]) * forward[1]).toBeLessThan(-4);
    expect(s.hand).toEqual([expect.closeTo(bar[0], 3), expect.closeTo(bar[1], 3)]);
    expect(s.far.hand).toEqual([expect.closeTo(bar[0], 3), expect.closeTo(bar[1], 3)]);
  }
});

test('skivstång i händerna lämnar händerna orörda', () => {
  const pose: Pose = { ...stand, hand: [20, 60] };
  expect(withGrip(pose, [{ kind: 'barbell' }])).toEqual(pose);
  expect(withGrip(pose, undefined)).toEqual(pose);
});

test('kettlebell hänger i armens riktning och hålls under händerna vid bröstet', () => {
  const s: Skeleton = solveSkeleton({ ...stand, hand: [60, 147] }, -1);
  const swing = bellAt(s, 'hands');
  expect(swing.body[1]).toBeCloseTo(s.hand[1], 3);
  expect(swing.body[0]).toBeGreaterThan(s.hand[0] + 8);
  const chest = bellAt(solveSkeleton({ ...stand, hand: [20, 146] }, -1), 'chest');
  expect(chest.body[1]).toBeLessThan(146 - 6);
  expect(Math.abs(chest.body[0] - 20)).toBeLessThan(4);
});

test('repet passerar under fötterna vid under-tiden och över huvudet ett halvt varv senare', () => {
  const s: Skeleton = solveSkeleton({ ...stand, hand: [12, 95] }, -1);
  const bottom: Vec = ropeApex(s, { kind: 'rope', turns: 1, under: 0.5 }, 0.5, 2);
  expect(bottom[1]).toBeLessThan(0);
  expect(bottom[1]).toBeGreaterThanOrEqual(-4.5);
  const airborne: Skeleton = solveSkeleton({ ...stand, hip: [0, 108], ankle: [0, 20], hand: [12, 111] }, -1);
  expect(ropeApex(airborne, { kind: 'rope', turns: 1 }, 0, 2)[1]).toBeLessThan(10);
  const top: Vec = ropeApex(s, { kind: 'rope', turns: 1, under: 0.5 }, 1.5, 2);
  expect(top[1]).toBeGreaterThan(s.head[1] + 10);
  const twice: Vec = ropeApex(s, { kind: 'rope', turns: 2, under: 0.5 }, 1.5, 2);
  expect(twice[1]).toBeLessThan(0);
  const front: Vec = ropeApex(s, { kind: 'rope', turns: 1, under: 0 }, 1.5, 2);
  expect(front[0]).toBeGreaterThan(s.hip[0] + 20);
});

test('pedalen sitter under fotens mitt', () => {
  const p: Vec = pedalAt([0, 4], [16, 4]);
  expect(p[0]).toBeCloseTo(8, 3);
  expect(p[1]).toBeLessThan(4);
});

test('skelettet är ändligt för mål som inte går att nå', () => {
  const s: Skeleton = solveSkeleton(
    { ...stand, ankle: [0, 92], hand: [900, -900], far: { ankle: [-500, -500], hand: [0, 147] } },
    -1,
  );
  for (const v of [s.knee, s.ankle, s.toe, s.elbow, s.hand, s.far.knee, s.far.ankle, s.far.toe, s.far.elbow, s.far.hand]) {
    expect(finite(v)).toBe(true);
  }
  expect(dist(s.hip, s.far.ankle)).toBeLessThanOrEqual(90);
  expect(finite(heldBall({ ...stand, hand: [0, 147] }))).toBe(true);
});

test('knän och tår går aldrig under golvet i någon animation', () => {
  for (const m of movements) {
    for (let t = 0; t < loopSeconds(m.frames); t += 0.01) {
      const s: Skeleton = solveSkeleton(withGrip(poseAt(m.frames, t), m.props), m.elbow);
      const lowest: number = Math.min(s.knee[1], s.far.knee[1], s.toe[1], s.far.toe[1]);
      expect(lowest, `${m.id} vid ${t.toFixed(2)} s`).toBeGreaterThanOrEqual(FLOOR);
    }
  }
});
