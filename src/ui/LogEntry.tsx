import type { JSX, TargetedInputEvent } from 'preact';
import { useState } from 'preact/hooks';
import type { Block, Content, Movement, Session } from '../content/types';
import { resultOf, type BlockResult } from '../engine/block';
import type { ActiveSession, LogInput } from '../flow/session';
import type { Feel, SessionLog } from '../store/types';
import { hasWorkingWeight } from '../suggest/strength';
import { ClickShield } from './ClickShield';
import {
  amrapCounts,
  blockTitle,
  buildSets,
  currentMovement,
  extraLabel,
  FEEL_LABEL,
  forTimeLogText,
  formatKg,
  itemLines,
  suggestedKg,
  type AmrapCounts,
} from './display';
import { parseCount, parseKg } from './parse';

const FEELS: Feel[] = ['easy', 'ok', 'hard'];

interface Row {
  weight: string;
  reps: string;
}

function initialRows(content: Content, block: Block, result: BlockResult, logs: SessionLog[]): Row[] {
  if (block.kind !== 'strength') return [];
  const kg: number | null = suggestedKg(content, block, logs);
  const weight: string = kg === null ? '' : formatKg(kg);
  return Array.from({ length: result.setsDone ?? 0 }, () => ({ weight, reps: String(block.reps) }));
}

export function LogEntry(props: {
  content: Content;
  session: Session;
  active: ActiveSession;
  logs: SessionLog[];
  onSubmit: (input: LogInput) => void;
}): JSX.Element {
  const { content, session, active, logs } = props;
  const block: Block | undefined = session.blocks[active.blockIndex];
  const result: BlockResult = block !== undefined && active.blockState !== null ? resultOf(block, active.blockState) : {};
  const [rows, setRows] = useState<Row[]>(() => (block === undefined ? [] : initialRows(content, block, result, logs)));
  const [extra, setExtra] = useState<string>('');
  const [roundsField, setRoundsField] = useState<string>(String(result.rounds ?? 0));
  const [itemsField, setItemsField] = useState<string>(String(result.extraItems ?? 0));
  const [feel, setFeel] = useState<Feel | null>(null);
  if (block === undefined) return <div class="screen" />;

  const built = buildSets(rows);
  const extraReps: number | null = extra.trim() === '' ? null : parseCount(extra);
  const lines: string[] = itemLines(content, block, active.levels, session.week);
  const counts: AmrapCounts = amrapCounts(
    { rounds: roundsField, extraItems: itemsField },
    { rounds: result.rounds ?? 0, extraItems: result.extraItems ?? 0 },
    lines.length,
  );
  const doneItems: number = counts.extraItems;
  const interrupted: Movement | null = currentMovement(content, block, active.levels, doneItems);

  const setRow = (index: number, change: Partial<Row>): void => {
    setRows(rows.map((row: Row, i: number) => (i === index ? { ...row, ...change } : row)));
  };

  const submit = (): void => {
    if (feel === null) return;
    const input: LogInput = { feel };
    if (block.kind === 'strength') input.sets = built.sets;
    if (block.kind === 'amrap') {
      input.rounds = counts.rounds;
      input.extraItems = counts.extraItems;
      if (extraReps !== null) input.extraReps = extraReps;
    }
    props.onSubmit(input);
  };

  return (
    <div class="screen log">
      <ClickShield />
      <h1>{blockTitle(content, session, active.blockIndex)}</h1>

      {block.kind === 'strength' && (
        <section>
          {block.calibrate && (
            <p>
              {hasWorkingWeight(block.movementId, logs)
                ? 'Nästa förslag följer dina tidigare pass, inte de här stigande seten.'
                : 'Logga bara set som kändes bra. Det tyngsta styr nästa förslag.'}
            </p>
          )}
          {rows.length === 0 && <p>Inga set gjordes.</p>}
          {rows.map((row: Row, i: number) => (
            <div class="set-row" key={i}>
              <span class="set-label">Set {i + 1}</span>
              <label>
                kg
                <input
                  class={parseKg(row.weight) === null ? 'invalid' : ''}
                  inputMode="decimal"
                  value={row.weight}
                  onInput={(e: TargetedInputEvent<HTMLInputElement>) => setRow(i, { weight: e.currentTarget.value })}
                />
              </label>
              <label>
                reps
                <input
                  class={row.reps.trim() !== '' && parseCount(row.reps) === null ? 'invalid' : ''}
                  inputMode="numeric"
                  value={row.reps}
                  onInput={(e: TargetedInputEvent<HTMLInputElement>) => setRow(i, { reps: e.currentTarget.value })}
                />
              </label>
              {built.invalid[i] === true && <span class="note">sparas inte</span>}
            </div>
          ))}
        </section>
      )}

      {block.kind === 'amrap' && (
        <section>
          <label class="field">
            Hela varv
            <input
              class={counts.invalid.rounds ? 'invalid' : ''}
              inputMode="numeric"
              value={roundsField}
              onInput={(e: TargetedInputEvent<HTMLInputElement>) => setRoundsField(e.currentTarget.value)}
            />
            {counts.invalid.rounds && <span class="note">ogiltigt, {counts.rounds} sparas</span>}
          </label>
          <label class="field">
            Rörelser klara i sista varvet
            <input
              class={counts.invalid.extraItems ? 'invalid' : ''}
              inputMode="numeric"
              value={itemsField}
              onInput={(e: TargetedInputEvent<HTMLInputElement>) => setItemsField(e.currentTarget.value)}
            />
            {counts.invalid.extraItems && <span class="note">ogiltigt, {counts.extraItems} sparas</span>}
          </label>
          {doneItems > 0 && <p>Klart i sista varvet: {lines.slice(0, doneItems).join(', ')}</p>}
          {interrupted !== null && (
            <label class="field">
              {extraLabel(block, doneItems)} av {interrupted.name} när tiden tog slut
              <input
                class={extra.trim() !== '' && extraReps === null ? 'invalid' : ''}
                inputMode="numeric"
                value={extra}
                onInput={(e: TargetedInputEvent<HTMLInputElement>) => setExtra(e.currentTarget.value)}
              />
            </label>
          )}
        </section>
      )}

      {block.kind === 'fortime' && (
        <section>
          <p class="big">{forTimeLogText(result)}</p>
        </section>
      )}

      <section>
        <h2>Hur kändes det?</h2>
        <div class="row">
          {FEELS.map((f: Feel) => (
            <button type="button" key={f} class={feel === f ? 'selected' : ''} aria-pressed={feel === f} onClick={() => setFeel(f)}>
              {FEEL_LABEL[f]}
            </button>
          ))}
        </div>
      </section>

      <button type="button" class="primary" disabled={feel === null} onClick={submit}>
        Spara
      </button>
    </div>
  );
}
