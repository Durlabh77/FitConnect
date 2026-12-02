import { createHash } from 'node:crypto';
import { ApiError } from '../../platform/errors';

/** Coalesce only active identical calls. Settled data and input values are never cached. */
export class InflightRequests {
  private pending = new Map<
    string,
    { promise: Promise<unknown>; controller: AbortController; users: number }
  >();
  async run<T>(
    input: unknown,
    work: (signal: AbortSignal) => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T> {
    if (signal?.aborted) throw new ApiError(499, 'INVALID_REQUEST', 'The request was canceled.');
    const key = createHash('sha256').update(JSON.stringify(input)).digest('hex');
    let entry = this.pending.get(key);
    if (!entry || entry.controller.signal.aborted) {
      const controller = new AbortController();
      entry = {
        controller,
        users: 0,
        promise: Promise.resolve()
          .then(() => work(controller.signal))
          .finally(() => {
            if (this.pending.get(key)?.controller === controller) this.pending.delete(key);
          }),
      };
      this.pending.set(key, entry);
    }
    const active = entry;
    active.users++;
    return new Promise<T>((resolve, reject) => {
      let finished = false;
      const finish = () => {
        if (finished) return false;
        finished = true;
        signal?.removeEventListener('abort', abort);
        active.users--;
        if (active.users === 0) active.controller.abort();
        return true;
      };
      const abort = () => {
        if (finish()) reject(new ApiError(499, 'INVALID_REQUEST', 'The request was canceled.'));
      };
      signal?.addEventListener('abort', abort, { once: true });
      active.promise.then(
        (value) => {
          if (finish()) resolve(value as T);
        },
        (error) => {
          if (finish()) reject(error);
        },
      );
    });
  }
}
