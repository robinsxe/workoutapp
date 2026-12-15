import type { Block, Content, Session, WorkItem } from './types';

function duplicates(ids: string[]): string[] {
  return ids.filter((id, index) => ids.indexOf(id) !== index);
}

function workItemsOf(block: Block): WorkItem[] {
  return block.kind === 'warmup' || block.kind === 'strength' ? [] : block.items;
}

export function validateContent(c: Content): string[] {
  const errors: string[] = [];
  const movementIds: Set<string> = new Set(c.movements.map((m) => m.id));
  const chainIds: Set<string> = new Set(c.chains.map((chain) => chain.id));
  const sessionIds: Set<string> = new Set(c.sessions.map((s) => s.id));

  for (const id of duplicates(c.movements.map((m) => m.id))) errors.push(`Dubbelt rörelse-id: ${id}`);
  for (const id of duplicates(c.chains.map((chain) => chain.id))) errors.push(`Dubbelt kedje-id: ${id}`);
  for (const id of duplicates(c.sessions.map((s) => s.id))) errors.push(`Dubbelt pass-id: ${id}`);

  for (const movement of c.movements) {
    const validFrames: number = movement.frames.filter((f) => f.dur > 0).length;
    if (movement.frames.length < 2 || validFrames !== movement.frames.length) {
      errors.push(`Rörelsen ${movement.id} behöver minst två frames med dur > 0`);
    }
    if (movement.cue.trim() === '') errors.push(`Rörelsen ${movement.id} saknar cue`);
  }

  const chainsPerMovement: Map<string, number> = new Map();
  for (const chain of c.chains) {
    for (const movementId of chain.movementIds) {
      if (!movementIds.has(movementId)) errors.push(`Kedjan ${chain.id} pekar på okänd rörelse ${movementId}`);
      chainsPerMovement.set(movementId, (chainsPerMovement.get(movementId) ?? 0) + 1);
    }
  }
  for (const movement of c.movements) {
    const count: number = chainsPerMovement.get(movement.id) ?? 0;
    if (count !== 1) errors.push(`Rörelsen ${movement.id} ligger i ${count} kedjor, ska ligga i exakt en`);
  }

  for (const session of c.sessions) {
    if (session.plannedMinutes < 45 || session.plannedMinutes > 60) {
      errors.push(`Passet ${session.id} har ${session.plannedMinutes} min, ska vara 45–60`);
    }
    for (const block of session.blocks) {
      if (block.kind === 'warmup') {
        for (const item of block.items) {
          if (!movementIds.has(item.movementId)) errors.push(`Passet ${session.id} pekar på okänd rörelse ${item.movementId}`);
        }
      } else if (block.kind === 'strength') {
        const movement = c.movements.find((m) => m.id === block.movementId);
        if (movement === undefined) {
          errors.push(`Passet ${session.id} pekar på okänd rörelse ${block.movementId}`);
        } else if (movement.load === null) {
          errors.push(`Styrkeblock i ${session.id} kräver en rörelse med vikt, ${block.movementId} saknar det`);
        }
      }
      for (const item of workItemsOf(block)) {
        if (!chainIds.has(item.chainId)) errors.push(`Passet ${session.id} pekar på okänd kedja ${item.chainId}`);
        if (block.kind !== 'interval' && !(item.reps !== undefined && item.reps > 0)) {
          errors.push(`Passet ${session.id} saknar antal för ${item.chainId}`);
        }
      }
      errors.push(...wodErrors(session.id, block));
    }
  }

  for (const id of c.program.sessionIds) {
    if (!sessionIds.has(id)) errors.push(`Programmet ${c.program.id} pekar på okänt pass ${id}`);
  }
  errors.push(...calibrationErrors(c));

  return errors;
}

const MAX_WOD_ITEMS = 3;

function wodErrors(sessionId: string, block: Block): string[] {
  const errors: string[] = [];
  const count: number = workItemsOf(block).length;
  if (count > MAX_WOD_ITEMS) errors.push(`Passet ${sessionId} har ${String(count)} rörelser i en WOD, max ${String(MAX_WOD_ITEMS)}`);
  if (count === 0) return errors;
  if (block.kind === 'emom' && block.minutes % count !== 0) {
    errors.push(`Passet ${sessionId}: EMOM på ${String(block.minutes)} min går inte jämnt ut på ${String(count)} rörelser`);
  }
  if (block.kind === 'interval' && block.rounds % count !== 0) {
    errors.push(`Passet ${sessionId}: intervall med ${String(block.rounds)} rundor går inte jämnt ut på ${String(count)} rörelser`);
  }
  return errors;
}

function calibrationErrors(c: Content): string[] {
  const errors: string[] = [];
  const used: Set<string> = new Set();
  for (const id of c.program.sessionIds) {
    const session: Session | undefined = c.sessions.find((s: Session) => s.id === id);
    if (session === undefined) continue;
    for (const block of session.blocks) {
      if (block.kind !== 'strength') continue;
      if (!used.has(block.movementId) && !block.calibrate) {
        errors.push(`Passet ${id} kör ${block.movementId} utan startmätning före`);
      } else if (used.has(block.movementId) && block.calibrate) {
        errors.push(`Passet ${id} har startmätning av ${block.movementId} fast lyftet redan körts`);
      }
      used.add(block.movementId);
    }
  }
  return errors;
}
