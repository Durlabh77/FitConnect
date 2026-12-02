import { completed, isolatedTestEnv, pnpm } from './lib.mjs';

const offline = process.argv.includes('--offline');
const env = {
  ...isolatedTestEnv(),
  RATE_LIMIT_MAX: '10000', // Scripted browser traffic; runtime defaults remain tested separately.
  API_PORT: offline ? '4101' : '4100',
  WEB_ORIGIN: offline ? 'http://127.0.0.1:4174' : 'http://127.0.0.1:4173',
  CORS_ALLOWED_ORIGINS: offline ? 'http://127.0.0.1:4174' : 'http://127.0.0.1:4173',
};
if (offline) {
  const unavailable = new URL(env.DATABASE_URL);
  unavailable.port = '1';
  env.DATABASE_URL = unavailable.toString();
} else {
  await completed(pnpm(['db:migrate:deploy'], { env }));
  await completed(pnpm(['db:seed'], { env }));
}
await completed(pnpm(['--filter', '@fitconnect/api', 'start'], { env }));
