import { systemStatusSchema, type SystemStatus } from '@fitconnect/shared';
import { ApiError } from '../../platform/errors';
import type { StatusRepository } from './repository';

export function systemService(repository: StatusRepository) {
  return {
    async status(requestId: string): Promise<SystemStatus> {
      try {
        const result = await repository.read();
        return systemStatusSchema.parse({
          data: {
            status: 'ready',
            database: 'reachable',
            fixture: result.fixture ? 'available' : 'not-seeded',
            checkedAt: new Date().toISOString(),
          },
          meta: { requestId },
        });
      } catch {
        throw new ApiError(
          503,
          'DEPENDENCY_UNAVAILABLE',
          'The service is temporarily unavailable. Please try again.',
        );
      }
    },
  };
}
