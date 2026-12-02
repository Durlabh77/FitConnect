import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: { alias: { '~': fileURLToPath(new URL('./apps/web/app', import.meta.url)) } },
  test: {
    include: [
      'packages/shared/src/**/*.test.ts',
      'apps/api/tests/unit/**/*.test.ts',
      'apps/web/tests/**/*.test.ts',
    ],
    environment: 'node',
    maxWorkers: 2,
    testTimeout: 10_000,
  },
});
