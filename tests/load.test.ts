import { expect, test } from 'vitest';
import { canWrite, type LoadState } from '../src/ui/load';

test.each([
  ['loading', false],
  ['failed', false],
  ['ready', true],
] as const)('canWrite(%s) is %s', (state: LoadState, expected: boolean) => {
  expect(canWrite(state)).toBe(expected);
});
