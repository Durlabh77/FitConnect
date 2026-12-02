import { rateLimit } from 'express-rate-limit';
import type { ApiConfig } from './config';
import { ApiError } from './errors';

export function createApiRateLimiter(config: ApiConfig) {
  return rateLimit({
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    limit: config.RATE_LIMIT_MAX,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_request, _response, next) =>
      next(new ApiError(429, 'RATE_LIMITED', 'Too many requests. Please try again later.')),
  });
}
