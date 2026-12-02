import { ConfigurationError } from '@fitconnect/shared';
import { apiEnvironment, parseApiConfig } from '../src/platform/config';
import { createDatabase } from '../src/platform/database';

const raw = apiEnvironment();
const config = parseApiConfig(raw);
if (!['local', 'test'].includes(config.APP_ENV)) throw new ConfigurationError(['APP_ENV']);
const url = new URL(config.DIRECT_DATABASE_URL ?? config.DATABASE_URL);
if (
  !['localhost', '127.0.0.1', '::1'].includes(url.hostname) ||
  !/^\/fitconnect_(local|test)$/.test(url.pathname)
)
  throw new ConfigurationError(['DIRECT_DATABASE_URL']);
const db = createDatabase({ ...config, DATABASE_URL: url.toString() });
try {
  await db.systemCheck.upsert({
    where: { key: 'development-foundation' },
    update: { value: 'Operational development fixture; not marketplace data.' },
    create: {
      key: 'development-foundation',
      value: 'Operational development fixture; not marketplace data.',
    },
  });
  console.log(
    'Development foundation fixture seeded (idempotent; no personal or marketplace records).',
  );
} finally {
  await db.$disconnect();
}
