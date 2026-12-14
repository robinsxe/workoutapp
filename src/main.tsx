import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import { App } from './ui/App';
import './ui/app.css';

registerSW({ immediate: true });

if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
  navigator.storage.persist().catch((): void => undefined);
}

const root: HTMLElement | null = document.getElementById('app');
if (root) {
  render(<App />, root);
}
