import type { JSX, TargetedEvent } from 'preact';
import { useState } from 'preact/hooks';
import { movementFor } from '../content/lookup';
import type { Chain, Content } from '../content/types';
import { parseImport, type ExportFile } from '../store/transfer';
import type { Settings as SettingsData } from '../store/types';
import { ArmButton } from './ArmButton';
import { levelChains } from './display';

export function Settings(props: {
  content: Content;
  settings: SettingsData;
  onSaveSettings: (next: SettingsData) => void;
  onExport: () => Promise<string | null>;
  onImport: (file: ExportFile) => void;
  onReset: () => void;
  onBack: () => void;
}): JSX.Element {
  const { content, settings } = props;
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<ExportFile | null>(null);

  const choose = async (input: HTMLInputElement): Promise<void> => {
    const file: File | undefined = input.files?.[0];
    input.value = '';
    if (file === undefined) return;
    setPending(null);
    let text: string;
    try {
      text = await file.text();
    } catch {
      setMessage('Filen kunde inte läsas.');
      return;
    }
    const parsed = parseImport(text);
    if (!parsed.ok) {
      setMessage(parsed.error);
      return;
    }
    setMessage(null);
    setPending(parsed.file);
  };

  return (
    <div class="screen settings">
      <div class="row">
        <button type="button" onClick={props.onBack}>
          Tillbaka
        </button>
      </div>
      <h1>Inställningar</h1>

      <section>
        <h2>Logg</h2>
        <div class="row">
          <button type="button" onClick={() => void props.onExport().then(setMessage)}>
            Exportera loggen
          </button>
          <label class="button">
            Importera fil
            <input
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e: TargetedEvent<HTMLInputElement>) => void choose(e.currentTarget)}
            />
          </label>
        </div>
        {message !== null && <p class="message">{message}</p>}
        {pending !== null && (
          <div class="card">
            <p>Filen innehåller {pending.logs.length} pass. Ersätta allt?</p>
            <div class="row">
              <button
                type="button"
                class="primary"
                onClick={() => {
                  props.onImport(pending);
                  setPending(null);
                  setMessage('Loggen är importerad.');
                }}
              >
                Ersätt allt
              </button>
              <button type="button" onClick={() => setPending(null)}>
                Avbryt
              </button>
            </div>
          </div>
        )}
      </section>

      <section>
        <h2>Startnivå per kedja</h2>
        {levelChains(content.chains).map((chain: Chain) => {
          const current: number = settings.levels[chain.id] ?? 0;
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
                    onClick={() => props.onSaveSettings({ ...settings, levels: { ...settings.levels, [chain.id]: level } })}
                  >
                    {movementFor(content, chain.id, level).name}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      <section>
        <h2>Återställ</h2>
        <ArmButton
          class="danger"
          label="Återställ allt"
          armedLabel="Tryck igen för att radera all logg"
          onConfirm={() => {
            props.onReset();
            setMessage('Allt är återställt.');
          }}
        />
      </section>
    </div>
  );
}
