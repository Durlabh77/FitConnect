import { describe, expect, it } from 'vitest';
import { systemViewSchema } from '@fitconnect/shared';

describe('status presentation contract', () => {
  it('represents a recoverable outage without internal service details', () => {
    expect(systemViewSchema.parse({ kind: 'unavailable', code: 'DEPENDENCY_UNAVAILABLE' })).toEqual(
      { kind: 'unavailable', code: 'DEPENDENCY_UNAVAILABLE' },
    );
    expect(
      systemViewSchema.safeParse({
        kind: 'unavailable',
        code: 'DEPENDENCY_UNAVAILABLE',
        databaseUrl: 'private',
      }).success,
    ).toBe(false);
  });
});
