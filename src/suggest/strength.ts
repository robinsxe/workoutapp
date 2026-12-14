import type { BlockLog, SessionLog, SetLog } from '../store/types';
import { CONFIG } from './config';

const ROUNDING_TOLERANCE = 1e-9;

function roundToStep(kg: number): number {
  const steps: number = Math.floor(kg / CONFIG.roundKg + 0.5 + ROUNDING_TOLERANCE);
  return Math.max(CONFIG.roundKg, steps * CONFIG.roundKg);
}

function liftedSets(block: BlockLog): SetLog[] {
  return (block.sets ?? []).filter((s: SetLog) => s.reps > 0);
}

function blockWeight(block: BlockLog): number {
  return Math.max(...liftedSets(block).map((s) => s.weightKg));
}

function clearedAllSets(block: BlockLog): boolean {
  const target: number | undefined = block.targetReps;
  const sets: SetLog[] = block.sets ?? [];
  if (block.targetSets !== undefined && sets.length < block.targetSets) return false;
  return target !== undefined && sets.every((s) => s.reps >= target);
}

export function suggestWeight(movementId: string, logs: SessionLog[]): number | null {
  const blocks: BlockLog[] = [...logs]
    .sort((a: SessionLog, b: SessionLog) => a.endedAt - b.endedAt)
    .flatMap((log: SessionLog) => log.blocks)
    .filter(
      (b: BlockLog) =>
        b.kind === 'strength' && b.movementIds.includes(movementId) && liftedSets(b).length > 0,
    );
  const latest: BlockLog | undefined = blocks[blocks.length - 1];
  if (latest === undefined) return null;
  if (latest.calibrate === true) return roundToStep(blockWeight(latest) * CONFIG.startFactor);

  const counted: BlockLog[] = blocks.filter((b: BlockLog) => b.calibrate !== true);
  const last: BlockLog | undefined = counted[counted.length - 1];
  if (last === undefined) return null;
  const weight: number = blockWeight(last);
  if (clearedAllSets(last)) return roundToStep(weight + CONFIG.incrementKg);

  const previous: BlockLog | undefined = counted[counted.length - 2];
  if (previous !== undefined && !clearedAllSets(previous) && blockWeight(previous) === weight) {
    return roundToStep(weight * CONFIG.deloadFactor);
  }
  return roundToStep(weight);
}
