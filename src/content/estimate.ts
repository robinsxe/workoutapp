import type { Block, Session } from './types';

const PREP_MIN = 4;
const WARMUP_ITEM_MIN = 1.2;
const SET_WORK_SEC = 40;
const CALIBRATION_LOADING_SEC = 40;
const COUNTDOWN_MIN = 10 / 60;
export const FORTIME_SHARE = 0.8;
const LOG_MIN = 1;
const TRANSITION_MIN = 1.5;

function blockMinutes(block: Block): number {
  switch (block.kind) {
    case 'warmup':
      return block.items.length * WARMUP_ITEM_MIN;
    case 'strength': {
      const setSec: number = SET_WORK_SEC + (block.calibrate ? CALIBRATION_LOADING_SEC : 0);
      return (block.sets * setSec + Math.max(block.sets - 1, 0) * block.restSec) / 60 + LOG_MIN;
    }
    case 'amrap':
    case 'emom':
      return block.minutes + COUNTDOWN_MIN + LOG_MIN;
    case 'fortime':
      return block.capMinutes * FORTIME_SHARE + COUNTDOWN_MIN + LOG_MIN;
    case 'interval':
      return (block.rounds * (block.workSec + block.restSec)) / 60 + COUNTDOWN_MIN + LOG_MIN;
  }
}

export function estimateMinutes(session: Session): number {
  const blocks: number = session.blocks.reduce((sum: number, block: Block) => sum + blockMinutes(block), 0);
  return PREP_MIN + blocks + Math.max(session.blocks.length - 1, 0) * TRANSITION_MIN;
}
