import { completed, isolatedTestEnv, pnpm } from './lib.mjs';

const env = isolatedTestEnv();
await completed(pnpm(['db:migrate:deploy'], { env }));
await completed(pnpm(['db:migrate:deploy'], { env }));
await completed(pnpm(['db:seed'], { env }));
await completed(pnpm(['db:seed'], { env }));
await completed(
  pnpm(['exec', 'vitest', 'run', '--config', 'vitest.integration.config.ts'], { env }),
);
