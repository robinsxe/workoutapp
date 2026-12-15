import type { SessionLog, Settings, Store } from '../store/types';

export type Exporter = (logs: SessionLog[], settings: Settings, now: number) => Promise<'done' | 'cancelled'>;

export async function exportFromStore(store: Store, exporter: Exporter, now: number): Promise<string | null> {
  let settings: Settings;
  try {
    const [logs, stored]: [SessionLog[], Settings] = await Promise.all([store.getLogs(), store.getSettings()]);
    settings = stored;
    if ((await exporter(logs, settings, now)) === 'cancelled') return null;
  } catch {
    return 'Exporten misslyckades. Försök igen.';
  }
  try {
    store.setSettings({ ...settings, lastExportAt: now }).catch((): void => undefined);
  } catch {
    return 'Loggen är exporterad.';
  }
  return 'Loggen är exporterad.';
}
