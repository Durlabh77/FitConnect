import { pnpm } from './lib.mjs';

// Each application loads only its own env file; do not merge API secrets into web.
const children = [
  pnpm(['--filter', '@fitconnect/api', 'dev']),
  pnpm(['--filter', '@fitconnect/web', 'dev']),
];
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill('SIGTERM');
  process.exitCode = code;
}
for (const child of children) child.once('exit', (code) => stop(code ?? 1));
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
