import path from 'node:path';
import { defineConfig } from 'vitest/config';

/**
 * Vitest covers pure logic only (`lib/**`) — the scramble algorithm and the
 * dot-matrix font. Visual and motion behaviour is verified in the browser,
 * not asserted against snapshots.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['lib/**/*.test.ts'],
    // No lib/ tests exist until Task 5; keep the script green until then.
    passWithNoTests: true,
  },
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, '.') },
  },
});
