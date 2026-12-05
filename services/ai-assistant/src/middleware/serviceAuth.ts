import { timingSafeEqual } from 'node:crypto';
import type { RequestHandler, Response } from 'express';

const MAX_USER_ID_LENGTH = 128;

/**
 * Only services/api may call this service. It presents a shared bearer token
 * and the authenticated user's ID in X-User-Id. services/api must set that
 * header from its own verified session and must strip any X-User-Id sent by
 * the browser. This service trusts the header only because the token proves
 * the caller is services/api.
 */
export function createServiceAuth(serviceToken: string): RequestHandler {
  const expected = Buffer.from(serviceToken);

  return (req, res, next) => {
    const header = req.get('authorization') ?? '';
    const presented = Buffer.from(header.startsWith('Bearer ') ? header.slice(7) : '');
    const userId = req.get('x-user-id')?.trim() ?? '';

    const tokenOk = presented.length === expected.length && timingSafeEqual(presented, expected);

    if (!tokenOk || userId.length === 0 || userId.length > MAX_USER_ID_LENGTH) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    res.locals.userId = userId;
    next();
  };
}

/** Reads the verified user ID. Throws if serviceAuth wasn't applied, which is a wiring bug. */
export function userIdOf(res: Response): string {
  const userId = res.locals.userId;
  if (typeof userId !== 'string') {
    throw new Error('userId missing: serviceAuth was not applied to this route');
  }
  return userId;
}
