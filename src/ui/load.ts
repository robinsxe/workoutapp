export type LoadState = 'loading' | 'failed' | 'ready';

export function canWrite(state: LoadState): boolean {
  return state === 'ready';
}
