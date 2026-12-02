import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const portArg = process.argv.indexOf('--database-port');
const port = portArg === -1 ? 5432 : Number(process.argv[portArg + 1]);
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw new Error('Invalid database port.');
for (const app of ['api', 'web']) {
  const target = new URL(`../apps/${app}/.env`, import.meta.url);
  if (existsSync(target)) {
    console.log(`${app}: existing environment preserved.`);
    continue;
  }
  let text = readFileSync(new URL(`../apps/${app}/.env.example`, import.meta.url), 'utf8');
  if (app === 'api') text = text.replaceAll('localhost:5432', `localhost:${port}`);
  writeFileSync(target, text, { flag: 'wx', mode: 0o600 });
  console.log(`${app}: private local environment created from its own example.`);
}
