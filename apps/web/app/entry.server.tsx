import { PassThrough } from 'node:stream';
import { createReadableStreamFromReadable } from '@react-router/node';
import { ServerRouter, type EntryContext, type RouterContextProvider } from 'react-router';
import { renderToPipeableStream, type RenderToPipeableStreamOptions } from 'react-dom/server';
import { isbot } from 'isbot';

export const streamTimeout = 5000;

// Never log router errors verbatim: they may contain arbitrary request URLs/queries.
export function handleError(_error: unknown, { request }: { request: Request }) {
  if (!request.signal.aborted) console.error('SSR_REQUEST_ERROR');
}

export default function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext,
  context: RouterContextProvider,
): Promise<Response> | Response {
  const nonce =
    'cspNonce' in context && typeof context.cspNonce === 'string' ? context.cspNonce : undefined;
  if (request.method === 'HEAD')
    return new Response(null, { status: responseStatusCode, headers: responseHeaders });
  return new Promise((resolve, reject) => {
    const userAgent = request.headers.get('user-agent');
    const ready: keyof RenderToPipeableStreamOptions =
      (userAgent && isbot(userAgent)) || routerContext.isSpaMode ? 'onAllReady' : 'onShellReady';
    const timeout = setTimeout(() => abort(), streamTimeout + 1000);
    const { pipe, abort } = renderToPipeableStream(
      <ServerRouter context={routerContext} url={request.url} {...(nonce ? { nonce } : {})} />,
      {
        nonce,
        [ready]() {
          const body = new PassThrough({
            final(callback) {
              clearTimeout(timeout);
              callback();
            },
          });
          responseHeaders.set('Content-Type', 'text/html; charset=utf-8');
          resolve(
            new Response(createReadableStreamFromReadable(body), {
              status: responseStatusCode,
              headers: responseHeaders,
            }),
          );
          pipe(body);
        },
        onShellError() {
          clearTimeout(timeout);
          reject(new Error('SSR rendering failed.'));
        },
        onError() {
          responseStatusCode = 500;
          console.error('SSR_STREAM_ERROR');
        },
      },
    );
  });
}
