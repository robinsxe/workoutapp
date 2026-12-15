import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import { Root } from './ui/Root';
import { createUpdater, type Updater } from './ui/update';
import './ui/app.css';

const updater: Updater = createUpdater({
  apply: (): Promise<void> => applyUpdate(),
  reload: (): void => window.location.reload(),
});

const applyUpdate: () => Promise<void> = registerSW({
  immediate: true,
  onNeedRefresh: (): void => updater.needRefresh(),
  onNeedReload: (): void => updater.needReload(),
  onRegisteredSW: (_url: string, registration: ServiceWorkerRegistration | undefined): void => updater.registered(registration),
});

document.addEventListener('visibilitychange', (): void => {
  if (document.visibilityState === 'visible') updater.foreground();
});

if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
  navigator.storage.persist().catch((): void => undefined);
}

const root: HTMLElement | null = document.getElementById('app');
if (root) {
  render(<Root updater={updater} />, root);
}
