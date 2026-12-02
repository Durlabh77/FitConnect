import { defineConfig } from 'prisma/config';
import { apiEnvironment } from './src/platform/config';
const env = apiEnvironment();

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: {
    url:
      env.DIRECT_DATABASE_URL ??
      env.DATABASE_URL ??
      'postgresql://invalid:invalid@127.0.0.1:1/invalid',
  },
});
