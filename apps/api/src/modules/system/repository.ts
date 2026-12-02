import type { Database } from '../../platform/database';

export interface StatusRepository {
  read(): Promise<{ fixture: boolean }>;
}

export function statusRepository(database: Database): StatusRepository {
  return {
    async read() {
      const rows = await database.$queryRaw<{ fixture: boolean }[]>`
        SELECT EXISTS (
          SELECT 1 FROM system_checks WHERE key = 'development-foundation'
        ) AS fixture
      `;
      const result = rows[0];
      if (!result || typeof result.fixture !== 'boolean')
        throw new Error('Unexpected database response');
      return result;
    },
  };
}
