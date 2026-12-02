import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { rateLimit } from 'express-rate-limit';
import {
  liveRadiusSchema,
  locationQuerySchema,
  placeIdSchema,
  photoNameSchema,
  externalCompareIdsSchema,
  locationsResponseSchema,
  placesResponseSchema,
  placeResponseSchema,
  placeComparisonResponseSchema,
  photoResponseSchema,
} from '@fitconnect/shared';
import { validateRequest } from '../../platform/validation';
import { ApiError } from '../../platform/errors';
import type { ApiConfig } from '../../platform/config';
import type { PlacesProvider } from './providers/places-provider';
import { GymDiscoveryService } from './service';
import type { Logger } from 'pino';

const coords = {
  lat: z.preprocess(
    (value) => (typeof value === 'string' && !value.trim() ? NaN : value),
    z.coerce.number().finite().min(-90).max(90),
  ),
  lng: z.preprocess(
    (value) => (typeof value === 'string' && !value.trim() ? NaN : value),
    z.coerce.number().finite().min(-180).max(180),
  ),
};
const nearby = z.object({ ...coords, radius: liveRadiusSchema.default(5000) }).strict();
const text = z
  .object({
    query: locationQuerySchema,
    lat: coords.lat.optional(),
    lng: coords.lng.optional(),
    radius: liveRadiusSchema.default(5000),
    pageToken: z.string().min(1).max(4096).optional(),
  })
  .strict()
  .refine((value) => (value.lat === undefined) === (value.lng === undefined));
function cancellation(_req: Request, res: Response, next: NextFunction) {
  const controller = new AbortController();
  res.locals.abortSignal = controller.signal;
  res.on('close', () => {
    if (!res.writableEnded) controller.abort();
  });
  next();
}
export function createGymDiscoveryModule(
  config: ApiConfig,
  provider?: PlacesProvider,
  logger?: Logger,
) {
  const router = Router(),
    service = new GymDiscoveryService(config, provider, undefined, logger);
  const limiter = rateLimit({
    windowMs: 60000,
    limit: config.PLACES_REQUESTS_PER_MINUTE,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new ApiError(429, 'RATE_LIMITED', 'Too many discovery requests. Retry later.')),
  });
  router.use(['/api/gyms', '/api/locations/resolve'], limiter, cancellation);
  const meta = (res: Response) => ({
    source: service.source,
    requestId: String(res.locals.requestId),
  });
  router.get(
    '/api/locations/resolve',
    validateRequest({ query: z.object({ q: locationQuerySchema }).strict() }),
    async (_req, res) => {
      const { q } = res.locals.validated.query as { q: string };
      res.json(
        locationsResponseSchema.parse({
          data: await service.resolve(q, res.locals.abortSignal),
          meta: meta(res),
        }),
      );
    },
  );
  router.get('/api/gyms/nearby', validateRequest({ query: nearby }), async (_req, res) => {
    const { lat, lng, radius } = res.locals.validated.query as z.infer<typeof nearby>;
    const page = await service.nearby({ lat, lng }, radius, res.locals.abortSignal);
    res.json(
      placesResponseSchema.parse({
        data: page.gyms,
        meta: {
          ...meta(res),
          nextPageToken: null,
          pagination: 'NONE',
          coverage: 'BOUNDED_PROVIDER_RESULTS',
          warnings: [
            'Nearby Search returns at most 20 ranked results; coverage is not exhaustive.',
          ],
        },
      }),
    );
  });
  router.get('/api/gyms/search', validateRequest({ query: text }), async (_req, res) => {
    const input = res.locals.validated.query as z.infer<typeof text>;
    const page = await service.text(
      input.query,
      input.lat === undefined ? undefined : { lat: input.lat, lng: input.lng! },
      input.radius,
      input.pageToken,
      res.locals.abortSignal,
    );
    res.json(
      placesResponseSchema.parse({
        data: page.gyms,
        meta: {
          ...meta(res),
          nextPageToken: page.nextPageToken,
          pagination: 'TEXT_SEARCH',
          coverage: 'BOUNDED_PROVIDER_RESULTS',
          warnings: [
            'Text search is a bounded ranked sample. Location bias is not a hard radius restriction. Filters apply only to returned records.',
          ],
        },
      }),
    );
  });
  router.get(
    '/api/gyms/compare',
    validateRequest({
      query: z
        .object({
          ids: z
            .string()
            .transform((value) =>
              value.split(',').map((id) => (id.startsWith('g:') ? id.slice(2) : id)),
            )
            .pipe(externalCompareIdsSchema),
        })
        .strict(),
    }),
    async (_req, res) => {
      const { ids } = res.locals.validated.query as { ids: string[] };
      res.json(
        placeComparisonResponseSchema.parse({
          data: await service.compare(ids, res.locals.abortSignal),
          meta: meta(res),
        }),
      );
    },
  );
  const params = z.object({ placeId: placeIdSchema }).strict();
  router.get(
    '/api/gyms/place/:placeId/photo',
    validateRequest({ params, query: z.object({ name: photoNameSchema }).strict() }),
    async (req, res) => {
      const { name } = res.locals.validated.query as { name: string };
      res.json(
        photoResponseSchema.parse({
          data: {
            url: await service.photo(String(req.params.placeId), name, res.locals.abortSignal),
          },
          meta: meta(res),
        }),
      );
    },
  );
  router.get(
    '/api/gyms/place/:placeId',
    validateRequest({ params, query: z.object({}).strict() }),
    async (req, res) => {
      res.json(
        placeResponseSchema.parse({
          data: await service.details(String(req.params.placeId), res.locals.abortSignal),
          meta: meta(res),
        }),
      );
    },
  );
  return { id: 'gym-discovery', router };
}
