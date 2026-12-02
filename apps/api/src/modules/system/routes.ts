import { Router } from 'express';
import { z } from 'zod';
import { validateRequest } from '../../platform/validation';
import type { ApiModule } from '../registry';
import type { StatusRepository } from './repository';
import { systemService } from './service';

export function createSystemModule(repository: StatusRepository): ApiModule {
  const router = Router();
  const service = systemService(repository);
  router.get(
    ['/health/live', '/health/ready', '/api/system/status', '/api/health', '/api/v1/health'],
    validateRequest({ query: z.object({}).strict() }),
    async (request, response) => {
      const requestId = String(response.locals.requestId);
      if (request.path === '/health/live') {
        response.json({ data: { status: 'ok' }, meta: { requestId } });
        return;
      }
      response.json(await service.status(requestId));
    },
  );
  return { id: 'system', router };
}
