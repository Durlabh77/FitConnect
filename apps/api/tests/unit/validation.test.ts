import { describe, expect, it } from 'vitest';
import express, { type ErrorRequestHandler } from 'express';
import request from 'supertest';
import { z } from 'zod';
import { validateRequest } from '../../src/platform/validation';
import { ApiError } from '../../src/platform/errors';
import { moduleRegistry } from '../../src/modules/registry';

describe('domain request foundations', () => {
  it('parses all request sections into locals and refuses extra or invalid write fields', async () => {
    const app = express();
    app.use(express.json());
    app.post(
      '/fixtures/:id',
      validateRequest({
        params: z.object({ id: z.uuid() }).strict(),
        query: z.object({ page: z.coerce.number().int().min(1) }).strict(),
        body: z.object({ label: z.string().trim().min(1).max(30) }).strict(),
      }),
      (_req, res) => {
        res.json(res.locals.validated);
      },
    );
    const handler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
      const safe =
        error instanceof ApiError
          ? error
          : new ApiError(500, 'INTERNAL_ERROR', 'Unexpected failure');
      res.status(safe.status).json({ code: safe.code, message: safe.message });
    };
    app.use(handler);
    const id = crypto.randomUUID();
    const valid = await request(app)
      .post(`/fixtures/${id}?page=2`)
      .send({ label: '  sample  ' })
      .expect(200);
    expect(valid.body).toEqual({ params: { id }, query: { page: 2 }, body: { label: 'sample' } });
    const paths = [
      `/fixtures/private-invalid?page=2`,
      `/fixtures/${id}?page=0`,
      `/fixtures/${id}?page=1&unexpected=private-value`,
    ];
    for (const path of paths) {
      const rejected = await request(app).post(path).send({ label: 'sample' }).expect(400);
      expect(rejected.body.code).toBe('INVALID_REQUEST');
      expect(rejected.text).not.toContain('private-');
    }
    await request(app)
      .post(`/fixtures/${id}?page=1`)
      .send({ label: 'sample', role: 'ADMIN' })
      .expect(400);
  });
  it('documents future module ownership without advertising implemented business endpoints', () => {
    expect(
      moduleRegistry.filter((module) => module.state === 'implemented').map((module) => module.id),
    ).toEqual(['system']);
    expect(new Set(moduleRegistry.map((module) => module.id)).size).toBe(moduleRegistry.length);
  });
});
