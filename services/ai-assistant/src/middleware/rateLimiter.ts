import type { RequestHandler } from 'express';
import { userIdOf } from './serviceAuth';

export interface RateLimitOptions {
  windowMs: number;
  max: number;
  now?: () => number;
}

/**
 * Per-user sliding-window limiter. Must run after serviceAuth.
 * Replace the in-memory map with Redis once more than one instance runs.
 */
export function createRateLimiter(opts: RateLimitOptions): RequestHandler {
  const now = opts.now ?? Date.now;
  const log = new Map<string, number[]>();
  let calls = 0;

  const sweep = (t: number): void => {
    for (const [key, stamps] of log) {
      if (!stamps.some((s) => t - s < opts.windowMs)) {
        log.delete(key);
      }
    }
  };

  return (_req, res, next) => {
    const key = userIdOf(res);
    const t = now();
    const recent = (log.get(key) ?? []).filter((s) => t - s < opts.windowMs);

    if (recent.length >= opts.max) {
      const retryAfterSec = Math.max(1, Math.ceil((recent[0] + opts.windowMs - t) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({ error: 'Too many requests. Please slow down.' });
      return;
    }

    recent.push(t);
    log.set(key, recent);

    // Drop idle users now and then so the map doesn't grow forever.
    calls += 1;
    if (calls % 1000 === 0) sweep(t);

    next();
  };
}
