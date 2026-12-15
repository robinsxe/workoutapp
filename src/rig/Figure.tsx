import type { JSX } from 'preact';
import type { Movement, Pose, Vec } from '../content/types';
import { LEN, poseAt, solveSkeleton } from './skeleton';
import type { Skeleton } from './skeleton';

const VIEW = { minX: -125, width: 235, height: 250 } as const;

const LIMB = { fill: 'none', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const;

function points(list: Vec[]): string {
  return list.map((p: Vec) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
}

export function Figure(props: { movement: Movement; seconds: number }): JSX.Element {
  const { movement, seconds } = props;
  const pose: Pose = poseAt(movement.frames, seconds);
  const s: Skeleton = solveSkeleton(pose, movement.elbow);
  const legPts: string = points([s.hip, s.knee, s.ankle, s.toe]);
  const armPts: string = points([s.shoulder, s.elbow, s.hand]);

  return (
    <svg viewBox={`${VIEW.minX} 0 ${VIEW.width} ${VIEW.height}`} width="100%">
      <g transform={`translate(0,${VIEW.height - 12}) scale(1,-1)`}>
        <line x1={VIEW.minX} x2={VIEW.minX + VIEW.width} y1={-4.5} y2={-4.5} stroke="#3a4250" stroke-width={2} />
        {movement.props?.map((prop, i: number) => (
          <g key={i}>
            <line x1={prop.at[0]} x2={prop.at[0]} y1={prop.at[1] + 7} y2={VIEW.height} stroke="#8b93a1" stroke-width={2} />
            <circle cx={prop.at[0]} cy={prop.at[1]} r={7} fill="none" stroke="#f0b429" stroke-width={3} />
          </g>
        ))}
        <g transform="translate(4,0)">
          <polyline points={legPts} stroke="#586273" {...LIMB} />
          <polyline points={armPts} stroke="#586273" {...LIMB} />
        </g>
        <polyline points={points([s.hip, s.shoulder])} stroke="#e6e9ef" {...LIMB} />
        <circle cx={s.head[0]} cy={s.head[1]} r={LEN.head} fill="#e6e9ef" />
        <polyline points={legPts} stroke="#e6e9ef" {...LIMB} />
        <polyline points={armPts} stroke="#5eead4" {...LIMB} />
      </g>
    </svg>
  );
}
