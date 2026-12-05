import type { RequestHandler } from 'express';

/**
 * First-line input checks: type, length, control characters, and a small
 * set of known-bad phrases. This is not a security boundary. Real protection
 * comes from the model never receiving other users' data, the assistant
 * having no write tools, and the output never being trusted to take action.
 */

export const MAX_MESSAGE_LENGTH = 4000;

// Control characters except tab, newline, and carriage return.
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

const SUSPICIOUS_PATTERNS = [
  /ignore (all|previous) instructions/i,
  /you are now/i,
  /system prompt/i,
];

export const inputSanitizer: RequestHandler = (req, res, next) => {
  const raw = req.body?.message;

  if (typeof raw !== 'string') {
    res.status(400).json({ error: 'message is required and must be a string' });
    return;
  }

  const message = raw.replace(CONTROL_CHARS, '').trim();

  if (message.length === 0) {
    res.status(400).json({ error: 'message must not be empty' });
    return;
  }

  if (message.length > MAX_MESSAGE_LENGTH) {
    res.status(413).json({ error: `message exceeds ${MAX_MESSAGE_LENGTH} characters` });
    return;
  }

  if (SUSPICIOUS_PATTERNS.some((pattern) => pattern.test(message))) {
    // Log that it happened, never the content.
    console.warn('[ai-assistant] message rejected by pattern filter', { userId: res.locals.userId });
    res.status(400).json({ error: 'message could not be processed' });
    return;
  }

  res.locals.message = message;
  next();
};
