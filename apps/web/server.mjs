import { randomBytes, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import { createRequestHandler } from '@react-router/express';
import { requestLogMetadata } from '@fitconnect/shared';
import { RouterContextProvider } from 'react-router';
import { existsSync, readFileSync } from 'node:fs';
import { parse } from 'dotenv';

process.env.NODE_ENV ??= 'production';
const localEnvUrl = new URL('./.env', import.meta.url);
const webEnvironment = {
  ...(existsSync(localEnvUrl) ? parse(readFileSync(localEnvUrl)) : {}),
  ...process.env,
};
const googleMapsEnabled = webEnvironment.ENABLE_LIVE_MAPS === 'true';

const app = express();
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.locals.cspNonce = randomBytes(24).toString('base64');
  next();
});
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          (_req, res) => `'nonce-${res.locals.cspNonce}'`,
          ...(googleMapsEnabled ? ['https://maps.googleapis.com', 'https://maps.gstatic.com'] : []),
        ],
        styleSrc: [
          "'self'",
          (_req, res) => `'nonce-${res.locals.cspNonce}'`,
          ...(googleMapsEnabled ? ['https://fonts.googleapis.com'] : []),
        ],
        ...(googleMapsEnabled
          ? {
              styleSrcAttr: ["'unsafe-inline'"],
              frameSrc: ['https://*.google.com'],
              workerSrc: ['blob:'],
            }
          : {}),
        imgSrc: [
          "'self'",
          'data:',
          'https://*.googleusercontent.com',
          ...(googleMapsEnabled
            ? ['https://*.googleapis.com', 'https://*.gstatic.com', 'https://*.google.com']
            : []),
        ],
        connectSrc: [
          "'self'",
          ...(googleMapsEnabled
            ? [
                'https://*.googleapis.com',
                'https://*.gstatic.com',
                'https://*.google.com',
                'data:',
                'blob:',
              ]
            : []),
        ],
        fontSrc: ["'self'", ...(googleMapsEnabled ? ['https://fonts.gstatic.com'] : [])],
        baseUri: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
  }),
);
app.use((_req, res, next) => {
  res.setHeader('X-Request-Id', randomUUID());
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(), microphone=()');
  next();
});
app.use((req, res, next) => {
  const started = performance.now();
  res.on('finish', () =>
    console.log(
      JSON.stringify(
        requestLogMetadata(req.method, req.path, res.statusCode, performance.now() - started),
      ),
    ),
  );
  next();
});
app.use(
  '/assets',
  express.static(fileURLToPath(new URL('./build/client/assets', import.meta.url)), {
    immutable: true,
    maxAge: '1y',
  }),
);
app.use(express.static(fileURLToPath(new URL('./build/client', import.meta.url))));
const build = await import('./build/server/index.js');
app.all(
  '/{*path}',
  createRequestHandler({
    build,
    mode: 'production',
    getLoadContext: (_req, res) =>
      Object.assign(new RouterContextProvider(), { cspNonce: res.locals.cspNonce }),
  }),
);
app.use((_error, _req, res, _next) => {
  res
    .status(500)
    .json({ error: { code: 'INTERNAL_ERROR', message: 'The page is temporarily unavailable.' } });
});
const port = Number(process.env.PORT ?? '5173');
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw new Error('Invalid configuration keys: PORT');
const server = app.listen(port, process.env.HOST ?? '127.0.0.1', () =>
  console.log(`FitConnect web listening on port ${port}`),
);
server.on('error', () => {
  console.error('Web listener failed.');
  process.exitCode = 1;
});
for (const signal of ['SIGTERM', 'SIGINT'])
  process.once(signal, () => {
    const deadline = setTimeout(() => process.exit(1), 10_000).unref();
    server.close(() => clearTimeout(deadline));
  });
