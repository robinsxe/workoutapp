import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import type { Block, Content, Movement, Session } from '../content/types';
import { viewBlock, type BlockEvent, type BlockView } from '../engine/block';
import type { ActiveSession } from '../flow/session';
import { Figure } from '../rig/Figure';
import type { SessionLog } from '../store/types';
import { ArmButton } from './ArmButton';
import { ClickShield } from './ClickShield';
import {
  ARM_GUARD_MS,
  blockTitle,
  clockCaption,
  currentMovement,
  formatClock,
  itemLines,
  phaseKey,
  progressText,
  strengthTarget,
  tapPrompt,
  visibleFrom,
} from './display';
import { wakeHeld } from './wake';

export function Run(props: {
  content: Content;
  session: Session;
  active: ActiveSession;
  logs: SessionLog[];
  now: number;
  onEvent: (event: BlockEvent) => void;
  onAbandon: (countsAsDone: boolean) => void;
}): JSX.Element {
  const { content, session, active, now } = props;
  const [asking, setAsking] = useState<boolean>(false);
  const block: Block | undefined = session.blocks[active.blockIndex];
  if (block === undefined || active.blockState === null) return <div class="run" />;

  const view: BlockView = viewBlock(block, active.blockState, now);
  const paused: boolean = active.blockState.pausedAt !== null;
  const movement: Movement | null = currentMovement(content, block, active.levels, view.itemIndex);
  const seconds: number = now / 1000;
  const lines: string[] = itemLines(content, block, active.levels, session.week);
  const from: number = visibleFrom(block, view);
  const prompt: string | null = tapPrompt(block, view);

  const tap = (e: PointerEvent): void => {
    e.preventDefault();
    props.onEvent({ type: 'tap' });
  };

  return (
    <div class={`run phase-${phaseKey(view)}`}>
      {!wakeHeld() && <div class="wake-warning">Skärmen kan släckas. Stäng av autolås i Inställningar.</div>}
      <header class="run-head">
        <div class="run-title">
          <span>{blockTitle(content, session, active.blockIndex)}</span>
          <span class="meta">
            Pass {session.number}, vecka {session.week}
          </span>
        </div>
        <div class="run-controls">
          <ArmButton label="Hoppa över" armedLabel="Tryck igen för att hoppa över" onConfirm={() => props.onEvent({ type: 'skip' })} />
          <button
            type="button"
            onClick={() => {
              setAsking(false);
              props.onEvent({ type: paused ? 'resume' : 'pause' });
            }}
          >
            {paused ? 'Fortsätt' : 'Paus'}
          </button>
        </div>
      </header>

      {paused ? (
        <div class="paused">
          {asking ? (
            <>
              <ClickShield ms={ARM_GUARD_MS} />
              <p class="big">Räkna passet som gjort?</p>
              <div class="row">
                <button type="button" class="primary" onClick={() => props.onAbandon(true)}>
                  Ja
                </button>
                <button type="button" class="primary" onClick={() => props.onAbandon(false)}>
                  Nej
                </button>
              </div>
            </>
          ) : (
            <>
              <p class="big">Pausad</p>
              <div class="row">
                <button type="button" class="primary" onClick={() => props.onEvent({ type: 'resume' })}>
                  Fortsätt
                </button>
                <ArmButton
                  label="Avsluta passet"
                  armedLabel="Tryck igen för att avsluta passet"
                  onConfirm={() => setAsking(true)}
                />
              </div>
            </>
          )}
        </div>
      ) : (
        <div class="tap-surface" onPointerDown={tap}>
          <div class="run-body">
            <div class="run-left">
              {movement !== null && (
                <>
                  <div class="figure">
                    <Figure movement={movement} seconds={seconds} />
                  </div>
                  <p class="movement-name">{movement.name}</p>
                  <p class="cue">"{movement.cue}"</p>
                  <p class="scaling">Skalning: {movement.scalingNote}</p>
                </>
              )}
            </div>
            <div class="run-right">
              <div class="clock">{formatClock(view.clockMs, view.clockDirection)}</div>
              <p class="caption">{clockCaption(block, view)}</p>
              <p class="progress">{progressText(block, view)}</p>
              {block.kind === 'strength' ? (
                <p class="items target">{strengthTarget(content, block, props.logs)}</p>
              ) : (
                <ul class="items">
                  {lines.slice(from).map((line: string, i: number) => (
                    <li key={from + i} class={from + i === view.itemIndex ? 'current' : ''}>
                      <span class="marker">{from + i === view.itemIndex ? '▸' : ''}</span>
                      {line}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <div class="prompt">{prompt ?? ''}</div>
        </div>
      )}
    </div>
  );
}
