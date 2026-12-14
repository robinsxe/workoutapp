import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  oxc: {
    jsx: {
      importSource: 'preact',
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
