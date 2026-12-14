import type { Chain } from '../content/types';
import type { BlockLog, Feel, SessionLog } from '../store/types';
import { CONFIG } from './config';

type LevelChange = 'up' | 'down' | 'stay';

function trailing(feels: Feel[], count: number, wanted: Feel): boolean {
  return feels.length >= count && feels.slice(-count).every((f: Feel) => f === wanted);
}

export function suggestLevel(
  chain: Chain,
  currentLevel: number,
  logs: SessionLog[],
): { level: number; change: LevelChange } {
  const top: number = chain.movementIds.length - 1;
  if (top < 0) return { level: 0, change: 'stay' };
  const start: number = Number.isInteger(currentLevel) ? currentLevel : 0;
  const level: number = Math.min(Math.max(start, 0), top);
  const movementId: string = chain.movementIds[level] ?? '';
  const chainBlocks: BlockLog[] = [...logs]
    .sort((a: SessionLog, b: SessionLog) => a.endedAt - b.endedAt)
    .flatMap((log: SessionLog) => log.blocks)
    .filter((b: BlockLog) => b.movementIds.some((id: string) => chain.movementIds.includes(id)));

  const feels: Feel[] = [];
  for (let i: number = chainBlocks.length - 1; i >= 0; i -= 1) {
    const block: BlockLog | undefined = chainBlocks[i];
    if (block === undefined || !block.movementIds.includes(movementId)) break;
    feels.unshift(block.feel);
  }

  let change: LevelChange = 'stay';
  if (trailing(feels, CONFIG.hardStreakDown, 'hard')) {
    change = 'down';
  } else if (trailing(feels, CONFIG.easyStreakUp, 'easy')) {
    change = 'up';
  } else if (
    feels.length >= CONFIG.cleanStreakUp &&
    feels.slice(-CONFIG.cleanStreakUp).every((f: Feel) => f !== 'hard')
  ) {
    change = 'up';
  }

  const target: number = Math.min(Math.max(level + (change === 'up' ? 1 : change === 'down' ? -1 : 0), 0), top);
  return target === level ? { level, change: 'stay' } : { level: target, change };
}
