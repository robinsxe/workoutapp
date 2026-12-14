import { render } from 'preact';
import { App } from './ui/App';
import './ui/app.css';

const root: HTMLElement | null = document.getElementById('app');
if (root) {
  render(<App />, root);
}
