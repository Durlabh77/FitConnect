import { describe, expect, it, vi } from 'vitest';
import { createApiClient } from '../app/lib/api-client';

const health = {
  data: {
    status: 'ready',
    database: 'reachable',
    fixture: 'not-seeded',
    checkedAt: new Date().toISOString(),
  },
  meta: { requestId: crypto.randomUUID() },
};

describe('typed API client', () => {
  it('uses bounded no-store requests and returns only validated health/diagnostic contracts', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json(health))
      .mockResolvedValueOnce(
        Response.json({ kind: 'unavailable', code: 'DEPENDENCY_UNAVAILABLE' }),
      );
    const client = createApiClient('https://api.example.com', fetcher);
    expect(await client.health()).toEqual(health);
    expect(String(fetcher.mock.calls[0]?.[0])).toBe('https://api.example.com/api/v1/health');
    expect(fetcher.mock.calls[0]?.[1]).toMatchObject({
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    expect(fetcher.mock.calls[0]?.[1]?.signal).toBeInstanceOf(AbortSignal);
    expect(await client.diagnostics()).toEqual({
      kind: 'unavailable',
      code: 'DEPENDENCY_UNAVAILABLE',
    });
  });
  it('handles network, invalid JSON, malformed success and safe HTTP errors without leaking payloads', async () => {
    const cases = [
      {
        fetcher: vi.fn<typeof fetch>().mockRejectedValue(new Error('private-network-details')),
        code: 'NETWORK_ERROR',
      },
      {
        fetcher: vi.fn<typeof fetch>().mockResolvedValue(new Response('private-invalid-json')),
        code: 'INVALID_RESPONSE',
      },
      {
        fetcher: vi
          .fn<typeof fetch>()
          .mockResolvedValue(Response.json({ password: 'private-response' })),
        code: 'INVALID_RESPONSE',
      },
      {
        fetcher: vi.fn<typeof fetch>().mockResolvedValue(
          Response.json(
            {
              error: {
                code: 'RATE_LIMITED',
                message: 'private-provider-message',
                requestId: crypto.randomUUID(),
              },
            },
            { status: 429 },
          ),
        ),
        code: 'RATE_LIMITED',
      },
      {
        fetcher: vi
          .fn<typeof fetch>()
          .mockResolvedValue(new Response('private-error-page', { status: 503 })),
        code: 'HTTP_ERROR',
      },
    ];
    for (const { fetcher, code } of cases) {
      await expect(
        createApiClient('http://localhost:4000', fetcher).health(),
      ).rejects.toMatchObject({ code });
      await expect(createApiClient('http://localhost:4000', fetcher).health()).rejects.not.toThrow(
        'private-',
      );
    }
  });
  it('rejects credential-bearing, non-HTTP and path-bearing origins', () => {
    for (const value of [
      'https://user:private@example.com',
      'file:///private',
      'https://example.com/private',
      'invalid-private',
    ]) {
      expect(() => createApiClient(value)).toThrow('The request could not be completed.');
    }
  });
});
