import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { movementFor } from '../content/lookup';
import type { Block, Chain, Content, Movement, Session } from '../content/types';
import type { ActiveSession } from '../flow/session';
import type { SessionLog, Settings as SettingsData } from '../store/types';
import { suggestLevel } from '../suggest/scaling';
import { formatKg, suggestedKg } from './display';

function loadRow(content: Content, block: Extract<Block, { kind: 'strength' }>, logs: SessionLog[]): string {
  const movement: Movement | undefined = content.movements.find((m: Movement) => m.id === block.movementId);
  const name: string = movement?.name ?? block.movementId;
  const kg: number | null = suggestedKg(content, block, logs);
  if (block.calibrate) return `${name}: startmätning, öka vikten set för set${kg === null ? '' : ` (förslag: ${formatKg(kg)} kg)`}`;
  return kg === null ? `${name}: välj en vikt du klarar ${block.reps} reps med` : `${name}: ${formatKg(kg)} kg`;
}

export function Prep(props: {
  content: Content;
  session: Session;
  active: ActiveSession;
  settings: SettingsData;
  logs: SessionLog[];
  onLevel: (chainId: string, level: number) => void;
  onAccept: (chainId: string, level: number) => void;
  onBegin: () => void;
  onCancel: () => void;
}): JSX.Element {
  const { content, session, active, settings, logs } = props;
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const rows: string[] = [
    ...session.equipment,
    ...session.blocks
      .filter((b: Block): b is Extract<Block, { kind: 'strength' }> => b.kind === 'strength')
      .map((b) => loadRow(content, b, logs)),
  ];
  const chains: Chain[] = Object.keys(active.levels)
    .map((id: string) => content.chains.find((c: Chain) => c.id === id))
    .filter((c: Chain | undefined): c is Chain => c !== undefined);

  return (
    <div class="screen prep">
      <div class="row">
        <button type="button" onClick={props.onCancel}>
          Tillbaka
        </button>
      </div>
      <h1>
        Förberedelse · Vecka {session.week}, pass {session.number}
      </h1>

      <section>
        <h2>Hämta och lasta</h2>
        <ul class="checklist">
          {rows.map((text: string, i: number) => (
            <li key={i}>
              <label class={checked[i] === true ? 'done' : ''}>
                <input
                  type="checkbox"
                  checked={checked[i] === true}
                  onChange={() => setChecked({ ...checked, [i]: checked[i] !== true })}
                />
                {text}
              </label>
            </li>
          ))}
        </ul>
      </section>

      {chains.length > 0 && (
        <section>
          <h2>Nivå idag</h2>
          {chains.map((chain: Chain) => {
            const current: number = active.levels[chain.id] ?? 0;
            const suggestion = suggestLevel(chain, settings.levels[chain.id] ?? 0, logs);
            return (
              <div class="level" key={chain.id}>
                <h3>{chain.name}</h3>
                <div class="row">
                  {chain.movementIds.map((_id: string, level: number) => (
                    <button
                      type="button"
                      key={level}
                      class={level === current ? 'selected' : ''}
                      aria-pressed={level === current}
                      onClick={() => props.onLevel(chain.id, level)}
                    >
                      {movementFor(content, chain.id, level).name}
                    </button>
                  ))}
                </div>
                {suggestion.change !== 'stay' && (
                  <div class="suggestion">
                    <span>
                      Förslag: gå {suggestion.change === 'up' ? 'upp' : 'ner'} till{' '}
                      {movementFor(content, chain.id, suggestion.level).name}
                    </span>
                    <button type="button" onClick={() => props.onAccept(chain.id, suggestion.level)}>
                      Ta förslaget
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      <button type="button" class="primary" onClick={props.onBegin}>
        Börja
      </button>
    </div>
  );
}
