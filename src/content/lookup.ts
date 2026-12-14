import type { Content, Movement } from './types';

export function movementFor(c: Content, chainId: string, level: number): Movement {
  const chain = c.chains.find((candidate) => candidate.id === chainId);
  if (chain === undefined) {
    throw new Error(`Okänd kedja: ${chainId}`);
  }
  const index: number = Math.min(Math.max(Math.trunc(level), 0), chain.movementIds.length - 1);
  const movementId: string | undefined = chain.movementIds[index];
  const movement: Movement | undefined = c.movements.find((candidate) => candidate.id === movementId);
  if (movement === undefined) {
    throw new Error(`Okänd rörelse i kedja ${chainId}: ${String(movementId)}`);
  }
  return movement;
}
