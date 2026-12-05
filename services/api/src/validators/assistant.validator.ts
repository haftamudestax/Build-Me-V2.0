export const ASSISTANT_MESSAGE_MAX_LENGTH = 4000;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Removes control characters except tab, newline, and carriage return.
 * Written as a character-code check rather than a regex, because the
 * no-control-regex lint rule rejects control characters in regex literals.
 */
function stripControlChars(value: string): string {
  let out = "";

  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    const isTabOrNewline = code === 0x09 || code === 0x0a || code === 0x0d;
    const isControl = (code < 0x20 || code === 0x7f) && !isTabOrNewline;

    if (!isControl) {
      out += char;
    }
  }

  return out;
}

export interface AssistantMessageInput {
  message: string;
  conversationId?: string;
}

export type AssistantValidationResult<T> =
  | { valid: true; data: T }
  | { valid: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Validates the body for POST /api/assistant/message.
 * Only `message` and `conversationId` are read. Any other field is dropped,
 * so the browser cannot pass a userId or other internal values through.
 */
export function validateAssistantMessage(
  body: unknown,
): AssistantValidationResult<AssistantMessageInput> {
  if (!isRecord(body)) {
    return { valid: false, error: "A JSON object is required." };
  }

  if (typeof body.message !== "string") {
    return { valid: false, error: "message is required." };
  }

  const message = stripControlChars(body.message).trim();

  if (!message) {
    return { valid: false, error: "message must not be empty." };
  }

  if (message.length > ASSISTANT_MESSAGE_MAX_LENGTH) {
    return {
      valid: false,
      error: `message must be ${ASSISTANT_MESSAGE_MAX_LENGTH} characters or fewer.`,
    };
  }

  if (body.conversationId !== undefined && body.conversationId !== null) {
    if (typeof body.conversationId !== "string" || !UUID_PATTERN.test(body.conversationId)) {
      return { valid: false, error: "conversationId must be a valid UUID." };
    }

    return {
      valid: true,
      data: { message, conversationId: body.conversationId },
    };
  }

  return { valid: true, data: { message } };
}

/** Validates the :conversationId route parameter. */
export function validateConversationIdParam(
  value: unknown,
): AssistantValidationResult<string> {
  if (typeof value !== "string" || !UUID_PATTERN.test(value)) {
    return { valid: false, error: "conversationId must be a valid UUID." };
  }

  return { valid: true, data: value };
}
