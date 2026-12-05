import type { ErrorRequestHandler } from 'express';
import { AssistantError, type AssistantErrorCode } from '../errors';

/**
 * Maps every failure to a fixed, client-safe response. Provider messages,
 * stack traces, and internal details are logged here and never sent.
 */
const PUBLIC_RESPONSES: Record<AssistantErrorCode, { status: number; error: string }> = {
  UNAUTHORIZED: { status: 401, error: 'Unauthorized' },
  CONVERSATION_NOT_FOUND: { status: 404, error: 'Conversation not found.' },
  LLM_NOT_CONFIGURED: { status: 503, error: 'Assistant is temporarily unavailable.' },
  LLM_RATE_LIMITED: { status: 503, error: 'The assistant is busy right now. Please try again shortly.' },
  LLM_TIMEOUT: { status: 503, error: 'The assistant took too long to respond. Please try again.' },
  LLM_UNAVAILABLE: { status: 503, error: 'Assistant is temporarily unavailable.' },
  LLM_BAD_RESPONSE: { status: 502, error: 'Something went wrong. Please try again.' },
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof AssistantError) {
    console.error(`[ai-assistant] ${err.message}`);
    const mapped = PUBLIC_RESPONSES[err.code];
    if (err.code === 'LLM_RATE_LIMITED') res.setHeader('Retry-After', '30');
    res.status(mapped.status).json({ error: mapped.error });
    return;
  }

  // Errors from express.json() body parsing.
  const type = (err as { type?: string } | undefined)?.type;
  if (type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Malformed JSON.' });
    return;
  }
  if (type === 'entity.too.large') {
    res.status(413).json({ error: 'Request is too large.' });
    return;
  }

  console.error('[ai-assistant] unexpected error:', err);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
};
