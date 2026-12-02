import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.ts';
import type { ApiConfig } from './config';

export function createDatabase(config: Pick<ApiConfig, 'DATABASE_URL' | 'DB_QUERY_TIMEOUT_MS'>) {
  const adapter = new PrismaPg({
    connectionString: config.DATABASE_URL,
    connectionTimeoutMillis: config.DB_QUERY_TIMEOUT_MS,
    query_timeout: config.DB_QUERY_TIMEOUT_MS,
    options: `-c statement_timeout=${config.DB_QUERY_TIMEOUT_MS}`,
    max: 5,
    idleTimeoutMillis: 1000,
  });
  return new PrismaClient({ adapter });
}
export type Database = ReturnType<typeof createDatabase>;
