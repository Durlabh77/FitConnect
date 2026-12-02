import { describe, expect, it } from 'vitest';
import { createLogger } from '../../src/platform/logger';

describe('structured logger', () => {
  it('redacts credentials, cookies, bodies and query locations before writing', () => {
    let output = '';
    const logger = createLogger('info', {
      write: (line: string) => {
        output += line;
      },
    });
    logger.info(
      {
        password: 'secret-password',
        DATABASE_URL: 'secret-database',
        req: {
          url: '/?lat=private-location',
          query: { lat: 'private-location' },
          body: { narrative: 'private-body' },
          headers: { cookie: 'private-cookie', authorization: 'private-bearer' },
        },
        res: { headers: { 'set-cookie': 'private-session' } },
      },
      'safe event',
    );
    for (const value of [
      'secret-password',
      'secret-database',
      'private-location',
      'private-body',
      'private-cookie',
      'private-bearer',
      'private-session',
    ])
      expect(output).not.toContain(value);
    expect(output).toContain('[REDACTED]');
    expect(output).toContain('safe event');
  });
});
