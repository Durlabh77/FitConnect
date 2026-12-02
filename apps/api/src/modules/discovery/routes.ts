import { Router } from 'express';
import { z } from 'zod';
import {
  compareIdsSchema,
  discoveryQuerySchema,
  demoCatalogSchema,
  demoDetailSchema,
  demoCompareSchema,
} from '@fitconnect/shared';
import { demoProvider } from './demo-provider';
import { validateRequest } from '../../platform/validation';
import { ApiError } from '../../platform/errors';

export function createDemoDiscoveryModule() {
  const router = Router();
  router.get(
    '/api/demo/gyms',
    validateRequest({
      query: discoveryQuerySchema.extend({
        amenities: z.preprocess(
          (value) => (typeof value === 'string' ? [value] : value),
          discoveryQuerySchema.shape.amenities,
        ),
        equipment: z.preprocess(
          (value) => (typeof value === 'string' ? [value] : value),
          discoveryQuerySchema.shape.equipment,
        ),
      }),
    }),
    async (_req, res) => {
      const query = discoveryQuerySchema.parse(res.locals.validated.query);
      res.json(
        demoCatalogSchema.parse({
          data: await demoProvider.search(query),
          meta: { source: 'DEMO', distanceAvailable: false, requestId: res.locals.requestId },
        }),
      );
    },
  );
  router.get(
    '/api/demo/gyms/compare',
    validateRequest({
      query: z
        .object({
          ids: z
            .string()
            .transform((value) => value.split(','))
            .pipe(compareIdsSchema),
        })
        .strict(),
    }),
    async (_req, res) => {
      const ids = (res.locals.validated.query as { ids: string[] }).ids;
      const gyms = await Promise.all(ids.map((id) => demoProvider.details(id)));
      if (gyms.some((gym) => !gym)) throw new ApiError(404, 'NOT_FOUND', 'Demo gym not found.');
      res.json(
        demoCompareSchema.parse({
          data: gyms,
          meta: { source: 'DEMO', requestId: res.locals.requestId },
        }),
      );
    },
  );
  router.get(
    '/api/demo/gyms/:id',
    validateRequest({
      params: z.object({ id: z.string().regex(/^demo-[a-z-]+$/) }).strict(),
      query: z.object({}).strict(),
    }),
    async (req, res) => {
      const gym = await demoProvider.details(String(req.params.id));
      if (!gym) throw new ApiError(404, 'NOT_FOUND', 'Demo gym not found.');
      res.json(
        demoDetailSchema.parse({
          data: gym,
          meta: { source: 'DEMO', requestId: res.locals.requestId },
        }),
      );
    },
  );
  return { id: 'demo-discovery', router };
}
