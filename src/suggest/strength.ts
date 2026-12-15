import type { Load } from '../content/types';
import type { BlockLog, SessionLog, SetLog } from '../store/types';
import { CONFIG } from './config';

const ROUNDING_TOLERANCE = 1e-9;

function roundToStep(kg: number, load: Load): number {
  const steps: number = Math.floor(kg / load.stepKg + 0.5 + ROUNDING_TOLERANCE);
  return Math.max(load.minKg, steps * load.stepKg);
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

function liftedBlocks(movementId: string, logs: SessionLog[]): BlockLog[] {
  return [...logs]
    .sort((a: SessionLog, b: SessionLog) => a.endedAt - b.endedAt)
    .flatMap((log: SessionLog) => log.blocks)
    .filter(
      (b: BlockLog) =>
        b.kind === 'strength' && b.movementIds.includes(movementId) && liftedSets(b).length > 0,
    );
}

export function hasWorkingWeight(movementId: string, logs: SessionLog[]): boolean {
  return liftedBlocks(movementId, logs).some((b: BlockLog) => b.calibrate !== true);
}

export function suggestWeight(movementId: string, load: Load, logs: SessionLog[]): number | null {
  const blocks: BlockLog[] = liftedBlocks(movementId, logs);
  const latest: BlockLog | undefined = blocks[blocks.length - 1];
  if (latest === undefined) return null;
  const counted: BlockLog[] = blocks.filter((b: BlockLog) => b.calibrate !== true);
  const last: BlockLog | undefined = counted[counted.length - 1];
  if (last === undefined) return roundToStep(blockWeight(latest) * CONFIG.startFactor, load);
  const weight: number = blockWeight(last);
  if (clearedAllSets(last)) return roundToStep(weight + load.stepKg, load);

  const previous: BlockLog | undefined = counted[counted.length - 2];
  if (previous !== undefined && !clearedAllSets(previous) && blockWeight(previous) === weight) {
    return Math.max(load.minKg, Math.min(roundToStep(weight * CONFIG.deloadFactor, load), roundToStep(weight - load.stepKg, load)));
  }
  return roundToStep(weight, load);
}
