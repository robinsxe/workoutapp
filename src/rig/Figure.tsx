import type { JSX } from 'preact';
import type { Movement, Pose, Prop, Vec } from '../content/types';
import { withGrip } from './attach';
import { COLOR, drawProp, FLOOR, LEFT, RIGHT, TOP } from './equipment';
import type { Layer, Scene } from './equipment';
import { LEN, loopSeconds, poseAt, solveSkeleton } from './skeleton';
import type { Limbs, Skeleton } from './skeleton';

const HEIGHT = 250;

const LIMB = { fill: 'none', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const;

function points(list: Vec[]): string {
  return list.map((p: Vec) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
}

function legOf(s: Skeleton, limbs: Limbs): string {
  return points([s.hip, limbs.knee, limbs.ankle, limbs.toe]);
}

function armOf(s: Skeleton, limbs: Limbs): string {
  return points([s.shoulder, limbs.elbow, limbs.hand]);
}

export function Figure(props: { movement: Movement; seconds: number }): JSX.Element {
  const { movement, seconds } = props;
  const gear: Prop[] = movement.props ?? [];
  const pose: Pose = withGrip(poseAt(movement.frames, seconds), gear);
  const s: Skeleton = solveSkeleton(pose, movement.elbow);
  const scene: Scene = { pose, s, seconds, loop: loopSeconds(movement.frames) };
  const layer = (name: Layer): JSX.Element[] =>
    gear.flatMap((prop: Prop, i: number) => {
      const part: JSX.Element | null = drawProp(prop, name, scene);
      return part === null ? [] : [<g key={`${name}${i}`}>{part}</g>];
    });

  return (
    <svg viewBox={`${LEFT} 0 ${RIGHT - LEFT} ${HEIGHT}`} width="100%">
      <g transform={`translate(0,${TOP}) scale(1,-1)`}>
        <line x1={LEFT} x2={RIGHT} y1={FLOOR} y2={FLOOR} stroke={COLOR.dim} stroke-width={2} />
        {layer('back')}
        <g transform="translate(4,0)">
          {layer('far')}
          <polyline points={legOf(s, s.far)} stroke={COLOR.far} {...LIMB} />
          <polyline points={armOf(s, s.far)} stroke={COLOR.far} {...LIMB} />
        </g>
        <polyline points={points([s.hip, s.shoulder])} stroke={COLOR.figure} {...LIMB} />
        <circle cx={s.head[0]} cy={s.head[1]} r={LEN.head} fill={COLOR.figure} />
        {layer('middle')}
        <polyline points={legOf(s, s)} stroke={COLOR.figure} {...LIMB} />
        <polyline points={armOf(s, s)} stroke={COLOR.arm} {...LIMB} />
        {layer('front')}
      </g>
    </svg>
  );
}
