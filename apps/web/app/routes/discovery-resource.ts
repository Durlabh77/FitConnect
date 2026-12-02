import { discoveryActionSchema } from '@fitconnect/shared';
import { data, type ActionFunctionArgs } from 'react-router';
import { createApiClient, ApiClientError } from '~/lib/api-client';
import { webConfig } from '~/lib/config.server';

export async function action({ request }: ActionFunctionArgs) {
  const headers = {
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'no-referrer',
  };
  if (request.method !== 'POST' || request.headers.get('Origin') !== new URL(request.url).origin)
    return data({ error: { code: 'ORIGIN_DENIED' } }, { status: 403, headers });
  if (!request.headers.get('Content-Type')?.startsWith('application/json'))
    return data({ error: { code: 'INVALID_REQUEST' } }, { status: 400, headers });
  const declared = Number(request.headers.get('Content-Length') ?? 0);
  if (declared > 12000)
    return data({ error: { code: 'INVALID_REQUEST' } }, { status: 413, headers });
  let input: unknown;
  try {
    const reader = request.body?.getReader();
    if (!reader) return data({ error: { code: 'INVALID_REQUEST' } }, { status: 400, headers });
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let text = '',
      bytes = 0;
    try {
      for (;;) {
        const chunk = await reader.read();
        if (chunk.done) break;
        bytes += chunk.value.byteLength;
        if (bytes > 12000) {
          await reader.cancel();
          return data({ error: { code: 'INVALID_REQUEST' } }, { status: 413, headers });
        }
        text += decoder.decode(chunk.value, { stream: true });
      }
      input = JSON.parse(text + decoder.decode());
    } finally {
      reader.releaseLock();
    }
  } catch {
    return data({ error: { code: 'INVALID_REQUEST' } }, { status: 400, headers });
  }
  const parsed = discoveryActionSchema.safeParse(input);
  if (!parsed.success)
    return data({ error: { code: 'INVALID_REQUEST' } }, { status: 400, headers });
  try {
    return data(
      await createApiClient(webConfig().API_ORIGIN).discovery(parsed.data, request.signal),
      { headers },
    );
  } catch (error) {
    const safe = error instanceof ApiClientError ? error.code : 'DEPENDENCY_UNAVAILABLE';
    return data(
      { error: { code: safe } },
      { status: error instanceof ApiClientError ? (error.status ?? 503) : 503, headers },
    );
  }
}
export function loader() {
  throw new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
}
