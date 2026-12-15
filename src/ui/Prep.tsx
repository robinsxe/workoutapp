import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { movementFor } from '../content/lookup';
import type { Chain, Content, Session } from '../content/types';
import type { ActiveSession } from '../flow/session';
import type { SessionLog, Settings as SettingsData } from '../store/types';
import { suggestLevel } from '../suggest/scaling';
import { levelChains, prepLoadRows, type PrepLoads } from './display';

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
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const loads: PrepLoads = prepLoadRows(content, session, active.levels, logs);
  const rows: string[] = [...session.equipment, ...loads.strength, ...loads.wod];
  const chains: Chain[] = levelChains(
    Object.keys(active.levels)
      .map((id: string) => content.chains.find((c: Chain) => c.id === id))
      .filter((c: Chain | undefined): c is Chain => c !== undefined),
  );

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
            <li key={`${String(i)}:${text}`}>
              <label class={checked[text] === true ? 'done' : ''}>
                <input
                  type="checkbox"
                  checked={checked[text] === true}
                  onChange={() => setChecked({ ...checked, [text]: checked[text] !== true })}
                />
                {text}
              </label>
            </li>
          ))}
        </ul>
        {loads.wod.length > 0 && <p class="meta">Välj lättare om du inte klarar repsen i ett svep.</p>}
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
