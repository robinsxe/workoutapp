import type { JSX } from 'preact';
import type { Pose, Prop, Vec } from '../content/types';
import { backBar, bellAt, heldBall, pedalAt, ropeApex, SIZE } from './attach';
import { add, direction } from './geometry';
import type { Limbs, Skeleton } from './skeleton';

export type Layer = 'back' | 'far' | 'middle' | 'front';

export interface Scene {
  pose: Pose;
  s: Skeleton;
  seconds: number;
  loop: number;
}

export const COLOR = {
  figure: '#e6e9ef',
  far: '#586273',
  arm: '#5eead4',
  gear: '#f0b429',
  frame: '#8b93a1',
  dim: '#3a4250',
  solid: '#1b2029',
} as const;

export const TOP = 238;
export const LEFT = -125;
export const RIGHT = 110;
export const FLOOR = -4.5;

const GEAR_FILL = { fill: COLOR.gear, 'fill-opacity': 0.18 } as const;

function plate(at: Vec, r: number, hub: number): JSX.Element {
  return (
    <g>
      <circle cx={at[0]} cy={at[1]} r={r} {...GEAR_FILL} stroke={COLOR.gear} stroke-width={3} />
      <circle cx={at[0]} cy={at[1]} r={hub} fill={COLOR.gear} />
    </g>
  );
}

function line(a: Vec, b: Vec, stroke: string, width: number): JSX.Element {
  return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={stroke} stroke-width={width} stroke-linecap="round" />;
}

function crank(center: Vec, limbs: Limbs, stroke: string): JSX.Element {
  const pedal: Vec = pedalAt(limbs.ankle, limbs.toe);
  return (
    <g>
      {line(center, pedal, stroke, 4)}
      {line(add(pedal, [-5, 0]), add(pedal, [5, 0]), stroke, 4)}
    </g>
  );
}

function rope(scene: Scene, prop: Extract<Prop, { kind: 'rope' }>): JSX.Element {
  const hand: Vec = scene.s.hand;
  const apex: Vec = ropeApex(scene.s, prop, scene.seconds, scene.loop);
  const ahead: Vec = ropeApex(scene.s, prop, scene.seconds + scene.loop / (40 * prop.turns), scene.loop);
  const lag: Vec = direction(ahead, apex);
  const mid: Vec = [(hand[0] + apex[0]) / 2, (hand[1] + apex[1]) / 2];
  const length: number = Math.hypot(apex[0] - hand[0], apex[1] - hand[1]);
  const control: Vec = add(mid, lag, length * 0.3);
  return (
    <path
      d={`M${hand[0].toFixed(1)},${hand[1].toFixed(1)} Q${control[0].toFixed(1)},${control[1].toFixed(1)} ${apex[0].toFixed(1)},${apex[1].toFixed(1)}`}
      fill="none"
      stroke={COLOR.gear}
      stroke-width={3}
      stroke-linecap="round"
    />
  );
}

export function drawProp(prop: Prop, layer: Layer, scene: Scene): JSX.Element | null {
  const { s, pose } = scene;
  switch (prop.kind) {
    case 'rings':
      if (layer !== 'back') return null;
      return (
        <g>
          <line x1={prop.at[0]} x2={prop.at[0]} y1={prop.at[1] + 7} y2={250} stroke={COLOR.frame} stroke-width={2} />
          <circle cx={prop.at[0]} cy={prop.at[1]} r={7} fill="none" stroke={COLOR.gear} stroke-width={3} />
        </g>
      );
    case 'bar': {
      if (layer === 'middle' && prop.band === true) {
        const foot: Vec = pedalAt(s.ankle, s.toe);
        return (
          <path
            d={`M${prop.at[0] - 2},${prop.at[1]} L${foot[0]},${foot[1] - 1} L${prop.at[0] + 2},${prop.at[1]}`}
            fill="none"
            stroke={COLOR.gear}
            stroke-width={2.5}
            stroke-linejoin="round"
          />
        );
      }
      if (layer !== 'back') return null;
      const post: number = prop.at[0] - 45;
      return (
        <g>
          {line([post, FLOOR], [post, prop.at[1]], COLOR.frame, 4)}
          {line([post, prop.at[1]], prop.at, COLOR.frame, 3)}
          <circle cx={prop.at[0]} cy={prop.at[1]} r={4.5} fill={COLOR.gear} />
        </g>
      );
    }
    case 'box':
      if (layer !== 'back') return null;
      return (
        <rect
          x={prop.x}
          y={FLOOR}
          width={prop.width}
          height={prop.height}
          fill={COLOR.solid}
          stroke={COLOR.gear}
          stroke-width={2.5}
          stroke-linejoin="round"
        />
      );
    case 'wall':
      if (layer !== 'back') return null;
      return (
        <g>
          <rect x={prop.x} y={FLOOR} width={RIGHT - prop.x + 5} height={TOP - FLOOR + 20} fill={COLOR.solid} />
          {line([prop.x, FLOOR], [prop.x, TOP + 20], COLOR.frame, 3)}
          <rect x={prop.x - 4} y={prop.target - 7} width={4} height={14} fill={COLOR.gear} />
        </g>
      );
    case 'rower': {
      const rail: number = prop.seat - 7;
      if (layer === 'back') {
        const toeDir: Vec = direction(s.ankle, s.toe);
        const sole: Vec = [toeDir[1], -toeDir[0]];
        const heel: Vec = add(add(s.ankle, toeDir, -4), sole, 5);
        const tip: Vec = add(add(s.toe, toeDir, 2), sole, 5);
        return (
          <g>
            {line([LEFT + 10, rail], [prop.flywheel[0], rail], COLOR.frame, 4)}
            {line([LEFT + 14, rail], [LEFT + 14, FLOOR], COLOR.frame, 4)}
            {line(prop.flywheel, [prop.flywheel[0] + 6, FLOOR], COLOR.frame, 5)}
            {line([(heel[0] + tip[0]) / 2, (heel[1] + tip[1]) / 2], [(heel[0] + tip[0]) / 2, rail], COLOR.frame, 3)}
            {line(heel, tip, COLOR.frame, 4)}
            <circle cx={prop.flywheel[0]} cy={prop.flywheel[1]} r={20} fill={COLOR.solid} stroke={COLOR.frame} stroke-width={3} />
            <rect x={s.hip[0] - 12} y={prop.seat - 5} width={24} height={5} rx={2} fill={COLOR.gear} />
          </g>
        );
      }
      if (layer !== 'middle') return null;
      return (
        <g>
          {line(add(prop.flywheel, [-12, 8]), s.hand, COLOR.frame, 1.5)}
          {line(add(s.hand, [0, -5]), add(s.hand, [0, 5]), COLOR.gear, 4)}
        </g>
      );
    }
    case 'bike': {
      const fan: Vec = add(prop.crank, [48, 22]);
      if (layer === 'back') {
        const seat: Vec = add(s.hip, [-2, -9]);
        return (
          <g>
            {line([prop.crank[0] - 40, FLOOR + 2], [fan[0] + 18, FLOOR + 2], COLOR.frame, 4)}
            {line(prop.crank, seat, COLOR.frame, 5)}
            {line(add(prop.crank, [-10, 0]), [prop.crank[0] - 30, FLOOR + 2], COLOR.frame, 4)}
            {line(prop.crank, fan, COLOR.frame, 5)}
            {line(fan, [fan[0] + 6, FLOOR + 2], COLOR.frame, 4)}
            <circle cx={fan[0]} cy={fan[1]} r={22} fill={COLOR.solid} stroke={COLOR.frame} stroke-width={3} />
            {line(add(fan, [-6, 14]), s.hand, COLOR.frame, 4)}
            {line(add(seat, [-9, 0]), add(seat, [8, 0]), COLOR.gear, 5)}
            <circle cx={prop.crank[0]} cy={prop.crank[1]} r={5} fill={COLOR.frame} />
          </g>
        );
      }
      if (layer === 'far') return crank(prop.crank, s.far, COLOR.dim);
      if (layer === 'front') return crank(prop.crank, s, COLOR.gear);
      return null;
    }
    case 'rope':
      return layer === 'front' ? rope(scene, prop) : null;
    case 'barbell':
      if (layer !== 'front') return null;
      return plate(prop.on === 'back' ? backBar(pose) : s.hand, SIZE.plate, 4);
    case 'kettlebell': {
      if (layer !== 'middle') return null;
      const bell = bellAt(s, prop.on ?? 'hands');
      return (
        <g>
          <circle cx={bell.handle[0]} cy={bell.handle[1]} r={SIZE.bellHandle} fill="none" stroke={COLOR.gear} stroke-width={3} />
          <circle cx={bell.body[0]} cy={bell.body[1]} r={SIZE.bell} fill={COLOR.gear} />
        </g>
      );
    }
    case 'dumbbell':
      return layer === 'front' ? plate(s.hand, SIZE.dumbbell, 2.5) : null;
    case 'ball': {
      if (layer !== 'middle') return null;
      const at: Vec = pose.ball ?? heldBall(pose);
      return <circle cx={at[0]} cy={at[1]} r={SIZE.ball} {...GEAR_FILL} fill-opacity={0.35} stroke={COLOR.gear} stroke-width={3} />;
    }
  }
}
