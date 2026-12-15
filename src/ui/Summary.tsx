import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import type { Content, Session } from '../content/types';
import { finish, nextPointer, type ActiveSession } from '../flow/session';
import type { BlockLog, SessionLog, Settings as SettingsData } from '../store/types';
import { ClickShield } from './ClickShield';
import { blockResultText, exportReminder, FEEL_LABEL, logBlockLabel } from './display';

export function Summary(props: {
  content: Content;
  session: Session;
  active: ActiveSession;
  settings: SettingsData;
  onDone: () => void;
  onExport: () => Promise<string | null>;
}): JSX.Element {
  const { content, session, active, settings } = props;
  const [message, setMessage] = useState<string | null>(null);
  const now: number = Date.now();
  const done: SessionLog = finish(active, true, now);
  const pointer: number = nextPointer(content.program, settings, done);
  const nextId: string | undefined = content.program.sessionIds[pointer];
  const next: Session | undefined = content.sessions.find((s: Session) => s.id === nextId);
  const reminder: string | null = exportReminder(settings, now);

  return (
    <div class="screen summary">
      <ClickShield />
      <h1>
        Klart · Vecka {session.week}, pass {session.number}
      </h1>
      <ul class="results">
        {active.blocks.map((b: BlockLog) => (
          <li key={b.blockIndex}>
            <strong>{logBlockLabel(content, done, b)}</strong>
            <span>{blockResultText(b)}</span>
            <span class="meta">{FEEL_LABEL[b.feel]}</span>
          </li>
        ))}
      </ul>
      {next !== undefined && (
        <p>
          Nästa pass: vecka {next.week}, pass {next.number}
        </p>
      )}
      {reminder !== null && (
        <section class="card">
          <p>{reminder}</p>
          <button type="button" onClick={() => void props.onExport().then(setMessage)}>
            Exportera loggen
          </button>
        </section>
      )}
      {message !== null && <p>{message}</p>}
      <button type="button" class="primary" onClick={props.onDone}>
        Klar
      </button>
    </div>
  );
}
