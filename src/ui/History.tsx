import type { JSX } from 'preact';
import type { Content, Session } from '../content/types';
import type { BlockLog, SessionLog } from '../store/types';
import { blockResultText, blockTitle, FEEL_LABEL, formatKg, weightHistory, type WeightSeries } from './display';

function date(ms: number): string {
  return new Date(ms).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function History(props: { content: Content; logs: SessionLog[]; onBack: () => void }): JSX.Element {
  const { content, logs } = props;
  const newest: SessionLog[] = [...logs].sort((a: SessionLog, b: SessionLog) => b.endedAt - a.endedAt);
  const series: WeightSeries[] = weightHistory(content, logs);

  return (
    <div class="screen history">
      <div class="row">
        <button type="button" onClick={props.onBack}>
          Tillbaka
        </button>
      </div>
      <h1>Historik</h1>
      {newest.length === 0 && <p>Inga pass loggade än.</p>}
      <ul class="results">
        {newest.map((log: SessionLog) => {
          const session: Session | undefined = content.sessions.find((s: Session) => s.id === log.sessionId);
          return (
            <li key={log.id}>
              <strong>
                {date(log.endedAt)} · {session === undefined ? log.sessionId : `Vecka ${String(session.week)}, pass ${String(session.number)}`}
              </strong>
              {!log.finished && <span class="meta">avbrutet</span>}
              {!log.countsAsDone && <span class="meta">räknades inte som gjort</span>}
              {log.manual && <span class="meta">valt pass</span>}
              <ul>
                {log.blocks.map((b: BlockLog) => (
                  <li key={b.blockIndex}>
                    {session === undefined ? b.kind : blockTitle(content, session, b.blockIndex)}: {blockResultText(b)} ·{' '}
                    {FEEL_LABEL[b.feel]}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>

      {series.length > 0 && <h2>Vikter per rörelse</h2>}
      {series.map((s: WeightSeries) => (
        <section key={s.movementId}>
          <h3>{s.name}</h3>
          <ul>
            {s.entries.map((e: { endedAt: number; weightKg: number }, i: number) => (
              <li key={i}>
                {date(e.endedAt)}: {formatKg(e.weightKg)} kg
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
