import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Content, Session } from '../content/types';
import type { Settings as SettingsData } from '../store/types';
import { ArmButton } from './ArmButton';
import { sessionMovementNames, sessionsByWeek, suggestedSessionId, type WeekGroup } from './display';

export function Home(props: {
  content: Content;
  settings: SettingsData;
  onStart: (sessionId: string) => void;
  onSkip: () => void;
  onHistory: () => void;
  onSettings: () => void;
}): JSX.Element {
  const { content, settings } = props;
  const [choosing, setChoosing] = useState<boolean>(false);
  const nextId: string | undefined = suggestedSessionId(content.program, settings);
  const next: Session | undefined = content.sessions.find((s: Session) => s.id === nextId);
  const weeks: WeekGroup[] = sessionsByWeek(content);
  const picker = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (choosing) picker.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [choosing]);

  return (
    <div class="screen home">
      <h1>Dagens pass</h1>
      {next === undefined ? (
        <p>Programmet har inga pass.</p>
      ) : (
        <section class="card">
          <h2>
            Vecka {next.week} · Pass {next.number}
          </h2>
          <p class="meta">ca {next.plannedMinutes} min</p>
          <p>{sessionMovementNames(content, next, settings.levels).join(' · ')}</p>
          <button type="button" class="primary" onClick={() => props.onStart(next.id)}>
            Starta dagens pass
          </button>
        </section>
      )}

      <div class="row">
        <button type="button" onClick={() => setChoosing(!choosing)}>
          Välj annat pass
        </button>
        <ArmButton label="Hoppa över" armedLabel="Tryck igen för att hoppa över" onConfirm={props.onSkip} />
      </div>

      {choosing && (
        <div class="weeks" ref={picker}>
          {weeks.map((group: WeekGroup) => (
            <section class="week" key={group.week}>
              <h3>Vecka {group.week}</h3>
              <div class="row">
                {group.sessions.map((s: Session) => (
                  <button type="button" key={s.id} class={s.id === nextId ? 'selected' : ''} onClick={() => props.onStart(s.id)}>
                    Pass {s.number}
                    {s.id === nextId ? ' (dagens)' : ''}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <div class="row">
        <button type="button" onClick={props.onHistory}>
          Historik
        </button>
        <button type="button" onClick={props.onSettings}>
          Inställningar
        </button>
      </div>
    </div>
  );
}
