import type { JSX } from 'preact';
import { useErrorBoundary, useState } from 'preact/hooks';
import { createIdbStore } from '../store/idb';
import type { SessionLog, Settings, Store } from '../store/types';
import { App } from './App';
import { ArmButton } from './ArmButton';
import { exportLog } from './share';
import type { Updater } from './update';

const store: Store = createIdbStore();

export function Root(props: { updater: Updater }): JSX.Element {
  const [error, resetError]: [unknown, () => void] = useErrorBoundary();
  const [message, setMessage] = useState<string | null>(null);

  if (error === undefined) return <App store={store} updater={props.updater} />;

  const exportStored = async (): Promise<void> => {
    try {
      const [logs, settings]: [SessionLog[], Settings] = await Promise.all([store.getLogs(), store.getSettings()]);
      const outcome: 'done' | 'cancelled' = await exportLog(logs, settings, Date.now());
      setMessage(outcome === 'done' ? 'Loggen är exporterad.' : null);
    } catch {
      setMessage('Exporten misslyckades. Försök igen.');
    }
  };

  const discard = (): void => {
    store
      .setActive(null)
      .then(() => {
        setMessage(null);
        resetError();
      })
      .catch(() => setMessage('Kunde inte slänga passet. Försök igen.'));
  };

  return (
    <div class="app">
      <div class="screen">
        <h1>Något gick fel.</h1>
        <div class="row">
          <button type="button" onClick={() => void exportStored()}>
            Exportera loggen
          </button>
          <ArmButton class="danger" label="Släng pågående pass" armedLabel="Tryck igen för att slänga passet" onConfirm={discard} />
        </div>
        {message !== null && <p>{message}</p>}
      </div>
    </div>
  );
}
