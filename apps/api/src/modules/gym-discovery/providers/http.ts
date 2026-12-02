import { performance } from 'node:perf_hooks';
import { ApiError } from '../../../platform/errors';

export class ProviderHttp {
  private windowStart = 0;
  private count = 0;
  private failures = 0;
  private openUntil = 0;
  private pausedUntil = 0;
  private active = 0;
  readonly counters = { requests: 0, retries: 0, failures: 0 };
  constructor(
    private options: {
      fetcher: typeof fetch;
      timeoutMs: number;
      perMinute: number;
      now?: () => number;
      observe?: (
        operation: string,
        counters: { requests: number; retries: number; failures: number },
      ) => void;
    },
  ) {}
  private clock() {
    return this.options.now?.() ?? performance.now();
  }
  async json(
    operation: string,
    url: string,
    init: RequestInit,
    signal?: AbortSignal,
  ): Promise<unknown> {
    const deadline = this.clock() + this.options.timeoutMs;
    for (let attempt = 0; attempt < 2; attempt++) {
      const now = this.clock();
      if (signal?.aborted) throw new ApiError(499, 'INVALID_REQUEST', 'The request was canceled.');
      if (now < this.pausedUntil)
        throw new ApiError(
          429,
          'PROVIDER_QUOTA_EXCEEDED',
          'The location provider quota is temporarily exhausted.',
          Math.ceil((this.pausedUntil - now) / 1000),
        );
      if (this.active >= 6)
        throw new ApiError(429, 'RATE_LIMITED', 'Discovery is busy. Retry shortly.');
      if (now < this.openUntil)
        throw new ApiError(
          503,
          'PROVIDER_UNAVAILABLE',
          'Discovery is temporarily unavailable. Retry shortly.',
        );
      if (now - this.windowStart >= 60000) {
        this.windowStart = now;
        this.count = 0;
      }
      if (this.count >= this.options.perMinute)
        throw new ApiError(
          429,
          'PROVIDER_QUOTA_EXCEEDED',
          'Discovery request budget reached. Retry later.',
        );
      this.count++;
      this.counters.requests++;
      const remaining = Math.max(1, deadline - now);
      const timeout = AbortSignal.timeout(Math.ceil(remaining));
      this.active++;
      try {
        const response = await this.options.fetcher(url, {
          ...init,
          cache: 'no-store',
          redirect: 'error',
          signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        });
        if (response.status === 429) {
          const header = response.headers.get('retry-after');
          const seconds =
            header === null
              ? 60
              : /^\d+$/.test(header)
                ? Number(header)
                : (Date.parse(header) - Date.now()) / 1000;
          const delay = Number.isFinite(seconds)
            ? Math.max(1, Math.min(86400, Math.ceil(seconds)))
            : 60;
          this.pausedUntil = this.clock() + delay * 1000;
          throw new ApiError(
            429,
            'PROVIDER_QUOTA_EXCEEDED',
            'The location provider quota is temporarily exhausted.',
            delay,
          );
        }
        if (response.status === 401 || response.status === 403)
          throw new ApiError(
            503,
            'PROVIDER_AUTH_FAILED',
            'The location provider configuration could not be authorized.',
          );
        if (response.status === 404)
          throw new ApiError(404, 'NOT_FOUND', 'This place is no longer available.');
        if (response.status === 400)
          throw new ApiError(
            400,
            'INVALID_REQUEST',
            'The location provider rejected this request. Check the search values.',
          );
        if (!response.ok)
          throw new ApiError(503, 'PROVIDER_UNAVAILABLE', 'The location provider is unavailable.');
        let payload: unknown;
        try {
          payload = await response.json();
        } catch {
          if (timeout.aborted)
            throw new ApiError(
              504,
              'PROVIDER_TIMEOUT',
              'The location provider timed out. Please retry.',
            );
          throw new ApiError(
            502,
            'PROVIDER_INVALID_RESPONSE',
            'The location provider returned an invalid response.',
          );
        }
        this.failures = 0;
        return payload;
      } catch (error) {
        if (signal?.aborted)
          throw new ApiError(499, 'INVALID_REQUEST', 'The request was canceled.');
        const safe =
          error instanceof ApiError
            ? error
            : new ApiError(
                timeout.aborted ? 504 : 503,
                timeout.aborted ? 'PROVIDER_TIMEOUT' : 'PROVIDER_UNAVAILABLE',
                timeout.aborted
                  ? 'The location provider timed out. Please retry.'
                  : 'The location provider could not be reached.',
              );
        this.counters.failures++;
        if (safe.status === 503 || safe.status === 504) {
          this.failures++;
          if (this.failures >= 5) this.openUntil = this.clock() + 30000;
        }
        if (
          attempt === 0 &&
          safe.code === 'PROVIDER_UNAVAILABLE' &&
          this.clock() + 100 < deadline
        ) {
          this.counters.retries++;
          await new Promise<void>((resolve, reject) => {
            const timer = setTimeout(resolve, 50 + Math.floor(Math.random() * 40));
            signal?.addEventListener(
              'abort',
              () => {
                clearTimeout(timer);
                reject(new ApiError(499, 'INVALID_REQUEST', 'The request was canceled.'));
              },
              { once: true },
            );
          });
          continue;
        }
        throw safe;
      } finally {
        this.active--;
        this.options.observe?.(operation, { ...this.counters });
      }
    }
    throw new ApiError(503, 'PROVIDER_UNAVAILABLE', 'The location provider could not be reached.');
  }
}
