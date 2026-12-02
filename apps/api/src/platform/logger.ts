import pino, { type DestinationStream, type Logger } from 'pino';

export function createLogger(level = 'info', destination?: DestinationStream): Logger {
  return pino(
    {
      level,
      base: null,
      redact: {
        paths: [
          'password',
          'token',
          'secret',
          'DATABASE_URL',
          'DIRECT_DATABASE_URL',
          '*.password',
          '*.token',
          '*.secret',
          'req.body',
          'req.query',
          'req.url',
          'req.headers.authorization',
          'req.headers.cookie',
          'res.headers["set-cookie"]',
        ],
        censor: '[REDACTED]',
      },
    },
    destination,
  );
}
