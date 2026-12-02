import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';

export const root = fileURLToPath(new URL('../', import.meta.url));
export function appEnv(app) {
  const require = createRequire(new URL('../apps/api/package.json', import.meta.url));
  const { parse } = require('dotenv');
  let file = {};
  try {
    file = parse(readFileSync(new URL(`../apps/${app}/.env`, import.meta.url)));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  return { ...file, ...process.env };
}
export function pnpm(args, options = {}) {
  const entry = process.env.npm_execpath;
  if (!entry) throw new Error('Run this command through pnpm.');
  return spawn(
    entry.endsWith('.exe') ? entry : process.execPath,
    entry.endsWith('.exe') ? args : [entry, ...args],
    { cwd: root, stdio: 'inherit', ...options },
  );
}
export function completed(child) {
  return new Promise((resolve, reject) => {
    child.once('error', () => reject(new Error('Child command could not start.')));
    child.once('exit', (code) =>
      code === 0 ? resolve() : reject(new Error(`Child command failed (${code}).`)),
    );
  });
}
export function isolatedTestEnv() {
  const env = appEnv('api');
  if (!URL.canParse(env.TEST_DATABASE_URL ?? '') || !URL.canParse(env.DATABASE_URL ?? ''))
    throw new Error(
      'TEST_DATABASE_URL and DATABASE_URL must be valid separate local database URLs.',
    );
  const url = new URL(env.TEST_DATABASE_URL ?? 'postgresql://invalid@localhost/invalid');
  const development = new URL(env.DATABASE_URL ?? 'postgresql://invalid@localhost/invalid');
  if (
    !['localhost', '127.0.0.1', '::1'].includes(url.hostname) ||
    !url.pathname.endsWith('_test') ||
    (url.hostname === development.hostname &&
      url.port === development.port &&
      url.pathname === development.pathname)
  )
    throw new Error('TEST_DATABASE_URL must be a separate isolated local *_test database.');
  return {
    ...env,
    DEVELOPMENT_DATABASE_URL: env.DATABASE_URL,
    DATABASE_URL: url.toString(),
    DIRECT_DATABASE_URL: url.toString(),
    NODE_ENV: 'test',
    APP_ENV: 'test',
    ENABLE_LIVE_PROVIDER_CALLS: 'false',
    GOOGLE_PLACES_API_KEY: '',
    GOOGLE_GEOCODING_API_KEY: '',
  };
}
