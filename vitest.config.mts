import { defineConfig } from 'vitest/config';

/**
 * Only what goes wrong silently: a picture name that no longer exists, a
 * project that points at nothing. How it looks and moves is checked in the
 * browser (`npm run shot`, `npm run a11y`).
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
