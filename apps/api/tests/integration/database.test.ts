import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import pg from 'pg';
import { systemStatusSchema } from '@fitconnect/shared';
import { createApp } from '../../src/app';
import { parseApiConfig, assertIsolatedTestDatabase } from '../../src/platform/config';
import { createDatabase, type Database } from '../../src/platform/database';
import { createLogger } from '../../src/platform/logger';
import { statusRepository } from '../../src/modules/system/repository';

const testUrl = process.env.TEST_DATABASE_URL;
if (!testUrl)
  throw new Error('TEST_DATABASE_URL is required; integration tests cannot be skipped.');
assertIsolatedTestDatabase(testUrl, process.env.DEVELOPMENT_DATABASE_URL);
const config = parseApiConfig({
  ...process.env,
  NODE_ENV: 'test',
  APP_ENV: 'test',
  DATABASE_URL: testUrl,
  WEB_ORIGIN: 'http://localhost:5173',
  CORS_ALLOWED_ORIGINS: 'http://localhost:5173',
});
let db: Database;
let pool: pg.Pool;
beforeAll(async () => {
  db = createDatabase(config);
  pool = new pg.Pool({ connectionString: testUrl });
  await pool.query('SELECT 1');
});
afterAll(async () => {
  await db?.$disconnect();
  await pool?.end();
});

describe('real PostgreSQL foundation', () => {
  it('has deployed migrations and real PostGIS/btree_gist extensions', async () => {
    const result = await pool.query<{ extname: string }>(
      "SELECT extname FROM pg_extension WHERE extname IN ('postgis','btree_gist')",
    );
    expect(result.rows.map((r) => r.extname).sort()).toEqual(['btree_gist', 'postgis']);
    const geo = await pool.query<{ nearby: boolean }>(
      'SELECT ST_DWithin(ST_SetSRID(ST_MakePoint(77.5946,12.9716),4326)::geography, ST_SetSRID(ST_MakePoint(77.5946,12.9716),4326)::geography, 1) AS nearby',
    );
    expect(geo.rows[0]?.nearby).toBe(true);
    const migration = await pool.query<{ count: string }>(
      'SELECT count(*) FROM _prisma_migrations WHERE finished_at IS NOT NULL',
    );
    expect(Number(migration.rows[0]?.count)).toBeGreaterThanOrEqual(1);
  });
  it('serves an actual persisted fixture through API/repository/shared contract', async () => {
    const response = await request(
      createApp(config, statusRepository(db), createLogger('silent')),
    ).get('/api/system/status');
    expect(response.status).toBe(200);
    expect(systemStatusSchema.parse(response.body).data.fixture).toBe('available');
    for (const path of ['/api/health', '/api/v1/health']) {
      const alias = await request(createApp(config, statusRepository(db), createLogger('silent')))
        .get(path)
        .expect(200);
      expect(systemStatusSchema.parse(alias.body).data).toMatchObject({
        status: 'ready',
        database: 'reachable',
        fixture: 'available',
      });
    }
    expect(await db.systemCheck.count({ where: { key: 'development-foundation' } })).toBe(1);
  });
  it('enforces identity uniqueness, normalized email, role uniqueness and referential integrity', async () => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const id = randomUUID();
      const email = `integration-${id}@fitconnect.invalid`;
      await client.query(
        'INSERT INTO users (id,normalized_email,password_hash,display_name,updated_at) VALUES ($1,$2,$3,$4,now())',
        [id, email, 'test-only-hash', 'Integration fixture'],
      );
      await client.query('INSERT INTO user_roles (user_id,role) VALUES ($1,$2)', [id, 'USER']);
      const invalid = [
        {
          sql: 'INSERT INTO users (id,normalized_email,password_hash,display_name,updated_at) VALUES ($1,$2,$3,$4,now())',
          params: [randomUUID(), email, 'test-only-hash', 'Duplicate'],
          code: '23505',
        },
        {
          sql: 'INSERT INTO users (id,normalized_email,password_hash,display_name,updated_at) VALUES ($1,$2,$3,$4,now())',
          params: [randomUUID(), 'UPPER@fitconnect.invalid', 'test-only-hash', 'Invalid case'],
          code: '23514',
        },
        {
          sql: 'INSERT INTO user_roles (user_id,role) VALUES ($1,$2)',
          params: [id, 'USER'],
          code: '23505',
        },
        {
          sql: 'INSERT INTO user_roles (user_id,role) VALUES ($1,$2)',
          params: [randomUUID(), 'USER'],
          code: '23503',
        },
      ];
      for (const check of invalid) {
        await client.query('SAVEPOINT constraint_check');
        await expect(client.query(check.sql, check.params)).rejects.toMatchObject({
          code: check.code,
        });
        await client.query('ROLLBACK TO SAVEPOINT constraint_check');
      }
    } finally {
      await client.query('ROLLBACK');
      client.release();
    }
  });
  it('handles an actual network connection failure within the configured timeout', async () => {
    const unavailable = new URL(testUrl);
    unavailable.port = '1';
    const broken = createDatabase({
      DATABASE_URL: unavailable.toString(),
      DB_QUERY_TIMEOUT_MS: 500,
    });
    const app = createApp(
      { ...config, DB_QUERY_TIMEOUT_MS: 500 },
      statusRepository(broken),
      createLogger('silent'),
    );
    const started = performance.now();
    try {
      expect((await request(app).get('/health/live')).status).toBe(200);
      const response = await request(app).get('/health/ready');
      expect(response.status).toBe(503);
      expect(response.text).not.toContain(testUrl);
      for (const path of ['/api/health', '/api/v1/health']) {
        const alias = await request(app).get(path).expect(503);
        expect(alias.body.error.code).toBe('DEPENDENCY_UNAVAILABLE');
        expect(alias.text).not.toContain(testUrl);
      }
      expect(performance.now() - started).toBeLessThan(5000);
    } finally {
      await broken.$disconnect();
    }
  });
});
