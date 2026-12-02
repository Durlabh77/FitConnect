import { completed, pnpm, isolatedTestEnv } from './lib.mjs';
await completed(
  pnpm(['exec', 'tsx', 'apps/api/tests/fixtures/places-server.ts'], { env: isolatedTestEnv() }),
);
