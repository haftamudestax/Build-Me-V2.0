/**
 * Typed errors for the assistant. Each code maps to a fixed, client-safe
 * response in errorHandler. The `detail` text is for server logs only.
 */
export type AssistantErrorCode =
  | 'UNAUTHORIZED'
  | 'CONVERSATION_NOT_FOUND'
  | 'LLM_NOT_CONFIGURED'
  | 'LLM_RATE_LIMITED'
  | 'LLM_TIMEOUT'
  | 'LLM_UNAVAILABLE'
  | 'LLM_BAD_RESPONSE';

export class AssistantError extends Error {
  readonly code: AssistantErrorCode;

  constructor(code: AssistantErrorCode, detail?: string) {
    super(detail ? `${code}: ${detail}` : code);
    this.name = 'AssistantError';
    this.code = code;
  }
}
