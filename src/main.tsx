import { render } from 'preact';

const root: HTMLElement | null = document.getElementById('app');
if (root) {
  render(<h1>Träningsapp</h1>, root);
}
