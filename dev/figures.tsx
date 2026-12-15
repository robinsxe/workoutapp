import { render } from 'preact';
import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { movements } from '../src/content/movements';
import type { Keyframe, Movement } from '../src/content/types';
import { Figure } from '../src/rig/Figure';

const params: URLSearchParams = new URLSearchParams(window.location.search);
const ids: string[] = (params.get('ids') ?? '').split(',').filter((id: string) => id !== '');
const still: boolean = params.get('still') === '1';

function Live(props: { movement: Movement }): JSX.Element {
  const [seconds, setSeconds] = useState<number>(0);
  useEffect(() => {
    const start: number = performance.now();
    let handle = 0;
    const tick = (now: number): void => {
      setSeconds((now - start) / 1000);
      handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, []);
  return (
    <div class="live">
      <Figure movement={props.movement} seconds={seconds} />
      <p>live</p>
    </div>
  );
}

function reachedAt(frames: Keyframe[], index: number): number {
  return frames.slice(0, index + 1).reduce((sum: number, f: Keyframe) => sum + f.dur, 0);
}

function Card(props: { movement: Movement }): JSX.Element {
  const { movement } = props;
  return (
    <section class="movement">
      <h2>
        {movement.name}
        <span>{movement.id}</span>
      </h2>
      {movement.frames.length === 0 ? (
        <p class="missing">saknas</p>
      ) : (
        <div class="row">
          {!still && <Live movement={movement} />}
          {movement.frames.map((frame: Keyframe, index: number) => (
            <div class="still" key={index}>
              <Figure movement={movement} seconds={reachedAt(movement.frames, index)} />
              <p>
                {index} · {frame.dur} s{frame.ease !== undefined ? ` · ${frame.ease}` : ''}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

const shown: Movement[] = ids.length === 0 ? movements : movements.filter((m: Movement) => ids.includes(m.id));
const unknown: string[] = ids.filter((id: string) => !movements.some((m: Movement) => m.id === id));

const root: HTMLElement | null = document.getElementById('app');
if (root !== null) {
  render(
    <>
      {unknown.length > 0 && <p class="missing">Okända id: {unknown.join(', ')}</p>}
      {shown.map((m: Movement) => (
        <Card key={m.id} movement={m} />
      ))}
    </>,
    root,
  );
}
