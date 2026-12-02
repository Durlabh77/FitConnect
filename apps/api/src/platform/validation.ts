import type { RequestHandler } from 'express';
import type { z } from 'zod';
import { ApiError } from './errors';

export function validateRequest(
  schemas: Partial<Record<'params' | 'query' | 'body', z.ZodType>>,
): RequestHandler {
  return (request, response, next) => {
    const validated: Record<string, unknown> = {};
    for (const key of ['params', 'query', 'body'] as const) {
      const schema = schemas[key];
      if (!schema) continue;
      const result = schema.safeParse(request[key]);
      if (!result.success)
        return next(new ApiError(400, 'INVALID_REQUEST', 'Invalid request parameters.'));
      validated[key] = result.data;
    }
    response.locals.validated = validated;
    next();
  };
}
