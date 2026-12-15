import path from 'node:path';
import { defineConfig } from 'vitest/config';

/**
 * Vitest covers pure logic only (`src/lib/**`) — the IST status schedule and the
 * sticker drop maths. Visual and motion behaviour is verified in the browser via
 * `npm run shot`, not asserted against snapshots.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/lib/**/*.test.ts'],
  },
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, 'src') },
  },
});
