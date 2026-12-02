import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import express, { type ErrorRequestHandler } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { errorResponseSchema } from '@fitconnect/shared';
import type { Logger } from 'pino';
import type { ApiConfig } from './platform/config';
import { ApiError } from './platform/errors';
import type { StatusRepository } from './modules/system/repository';
import { createSystemModule } from './modules/system/routes';
import { createApiRateLimiter } from './platform/rate-limit';
import { createDemoDiscoveryModule } from './modules/discovery/routes';
import { createGymDiscoveryModule } from './modules/gym-discovery/routes';
import type { PlacesProvider } from './modules/gym-discovery/providers/places-provider';

export function createApp(
  config: ApiConfig,
  repository: StatusRepository,
  logger: Logger,
  placesProvider?: PlacesProvider,
) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.TRUST_PROXY_HOPS);
  app.use((req, res, next) => {
    const started = performance.now();
    res.locals.requestId = randomUUID();
    res.setHeader('X-Request-Id', String(res.locals.requestId));
    res.setHeader('Cache-Control', 'no-store');
    res.on('finish', () =>
      logger.info(
        {
          requestId: res.locals.requestId,
          method: req.method,
          route: typeof req.route?.path === 'string' ? req.route.path : 'unmatched',
          statusCode: res.statusCode,
          durationMs: Math.round(performance.now() - started),
        },
        'request completed',
      ),
    );
    next();
  });
  app.use(helmet());
  app.use(
    cors({
      credentials: true,
      methods: ['GET', 'HEAD', 'OPTIONS'],
      origin(origin, callback) {
        if (!origin || config.CORS_ALLOWED_ORIGINS.includes(origin)) callback(null, true);
        else callback(new ApiError(403, 'ORIGIN_DENIED', 'This origin is not permitted.'));
      },
    }),
  );
  app.use(express.json({ limit: '16kb', strict: true }));
  app.use(createApiRateLimiter(config));
  app.use(createSystemModule(repository).router);
  app.use(createGymDiscoveryModule(config, placesProvider, logger).router);
  // No synthetic endpoint is mounted in staging/production. Never a live fallback.
  if (['local', 'test'].includes(config.APP_ENV)) app.use(createDemoDiscoveryModule().router);
  app.use((_req, _res, next) =>
    next(new ApiError(404, 'NOT_FOUND', 'This endpoint does not exist.')),
  );
  const handleError: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
    let safe =
      error instanceof ApiError
        ? error
        : new ApiError(500, 'INTERNAL_ERROR', 'An unexpected error occurred.');
    if (error instanceof SyntaxError && 'body' in error)
      safe = new ApiError(400, 'INVALID_REQUEST', 'Invalid JSON body.');
    if (
      typeof error === 'object' &&
      error !== null &&
      'type' in error &&
      error.type === 'entity.too.large'
    )
      safe = new ApiError(413, 'INVALID_REQUEST', 'The request is too large.');
    const requestId = String(res.locals.requestId);
    if (safe.status === 429) res.setHeader('Retry-After', String(safe.retryAfterSeconds ?? 60));
    if (safe.status >= 500) logger.warn({ requestId, code: safe.code }, 'request unavailable');
    res
      .status(safe.status)
      .json(
        errorResponseSchema.parse({ error: { code: safe.code, message: safe.message, requestId } }),
      );
  };
  app.use(handleError);
  return app;
}
