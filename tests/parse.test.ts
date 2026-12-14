import { expect, test } from 'vitest';
import { parseCount, parseKg } from '../src/ui/parse';

test.each([
  ['42,5', 42.5],
  ['42.5', 42.5],
  [' 40 ', 40],
  ['500', 500],
  ['', null],
  ['   ', null],
  ['0', null],
  ['-5', null],
  ['abc', null],
  ['4x', null],
  ['501', null],
])('parseKg(%j)', (text: string, expected: number | null) => {
  expect(parseKg(text)).toBe(expected);
});

test.each([
  ['5', 5],
  ['0', 0],
  [' 12 ', 12],
  ['9999', 9999],
  ['5.5', null],
  ['-1', null],
  ['', null],
  ['abc', null],
  ['10000', null],
])('parseCount(%j)', (text: string, expected: number | null) => {
  expect(parseCount(text)).toBe(expected);
});
