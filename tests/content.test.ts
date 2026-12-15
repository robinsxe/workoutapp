import { expect, test } from 'vitest';
import { content as real } from '../src/content/sessions';
import { content } from './fixtures/sample';
import { movementFor } from '../src/content/lookup';
import { validateContent } from '../src/content/validate';
import type { Content } from '../src/content/types';

function mutated(change: (c: Content) => void): string[] {
  const copy: Content = structuredClone(content);
  change(copy);
  return validateContent(copy);
}

test('riktiga innehållet är giltigt', () => expect(validateContent(real)).toEqual([]));

test('exempelinnehållet är giltigt', () => expect(validateContent(content)).toEqual([]));

test('okänd rörelse i pass rapporteras', () => {
  const bad = structuredClone(content);
  bad.sessions[0]!.blocks.push({ kind: 'strength', movementId: 'finns-inte', sets: 3, reps: 5, restSec: 90, calibrate: false });
  expect(validateContent(bad)).toContainEqual(expect.stringContaining('finns-inte'));
});

test('okänd kedja i arbetsblock rapporteras', () => {
  const errors = mutated((c) => {
    c.sessions[0]!.blocks.push({ kind: 'amrap', minutes: 5, items: [{ chainId: 'okand-kedja', reps: 5 }] });
  });
  expect(errors).toContainEqual(expect.stringContaining('okand-kedja'));
});

test('okänd rörelse i kedja rapporteras', () => {
  const errors = mutated((c) => {
    c.chains[0]!.movementIds.push('saknad-rorelse');
  });
  expect(errors).toContainEqual(expect.stringContaining('saknad-rorelse'));
});

test('rörelse utan frames rapporteras', () => {
  const errors = mutated((c) => {
    c.movements[0]!.frames = [];
  });
  expect(errors).toContainEqual(expect.stringContaining(content.movements[0]!.id));
});

test('rörelse med frame med dur 0 rapporteras', () => {
  const errors = mutated((c) => {
    c.movements[1]!.frames[0]!.dur = 0;
  });
  expect(errors).toContainEqual(expect.stringContaining(content.movements[1]!.id));
});

test('dubbla rörelse-id rapporteras', () => {
  const errors = mutated((c) => {
    c.movements.push(structuredClone(c.movements[0]!));
  });
  expect(errors).toContainEqual(expect.stringContaining(content.movements[0]!.id));
});

test('dubbla kedje-id rapporteras', () => {
  const errors = mutated((c) => {
    c.chains.push({ id: 'pull', name: 'Dubblett', movementIds: [] });
  });
  expect(errors).toContainEqual(expect.stringContaining('pull'));
});

test('dubbla pass-id rapporteras', () => {
  const errors = mutated((c) => {
    c.sessions.push(structuredClone(c.sessions[0]!));
  });
  expect(errors).toContainEqual(expect.stringContaining('s1'));
});

test('rörelse i två kedjor rapporteras', () => {
  const errors = mutated((c) => {
    c.chains[1]!.movementIds.push('air-squat');
  });
  expect(errors).toContainEqual(expect.stringContaining('air-squat'));
});

test('rörelse utan kedja rapporteras', () => {
  const errors = mutated((c) => {
    c.chains = c.chains.filter((chain) => chain.id !== 'goblet-squat');
  });
  expect(errors).toContainEqual(expect.stringContaining('goblet-squat'));
});

test('styrkeblock på orelaterad rörelse rapporteras', () => {
  const errors = mutated((c) => {
    c.sessions[0]!.blocks.push({ kind: 'strength', movementId: 'air-squat', sets: 3, reps: 5, restSec: 90, calibrate: false });
  });
  expect(errors).toContainEqual(expect.stringContaining('air-squat'));
});

test('antal krävs i arbetsblock men inte i intervall', () => {
  const missing = mutated((c) => {
    c.sessions[0]!.blocks.push({ kind: 'amrap', minutes: 5, items: [{ chainId: 'squat' }] });
  });
  expect(missing).toContainEqual(expect.stringContaining('saknar antal för squat'));
  const interval = mutated((c) => {
    c.sessions[0]!.blocks.push({ kind: 'interval', workSec: 20, restSec: 10, rounds: 8, items: [{ chainId: 'squat' }] });
  });
  expect(interval).toEqual([]);
});

test('rörelse utan cue rapporteras', () => {
  const errors = mutated((c) => {
    c.movements[0]!.cue = ' ';
  });
  expect(errors).toContainEqual(expect.stringContaining('air-squat'));
});

test('pass under 45 min rapporteras', () => {
  const errors = mutated((c) => {
    c.sessions[1]!.plannedMinutes = 44;
  });
  expect(errors).toContainEqual(expect.stringContaining('s2'));
});

test('pass över 60 min rapporteras', () => {
  const errors = mutated((c) => {
    c.sessions[2]!.plannedMinutes = 61;
  });
  expect(errors).toContainEqual(expect.stringContaining('s3'));
});

test('program som pekar på okänt pass rapporteras', () => {
  const errors = mutated((c) => {
    c.program.sessionIds.push('s99');
  });
  expect(errors).toContainEqual(expect.stringContaining('s99'));
});

test('movementFor klämmer nivån till kedjans längd', () =>
  expect(movementFor(content, 'pull', 99).id).toBe('ring-row'));

test('movementFor klämmer negativ nivå till första rörelsen', () =>
  expect(movementFor(content, 'pull', -3).id).toBe('ring-row-high'));
