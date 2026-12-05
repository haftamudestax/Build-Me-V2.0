import { getAssistantConfig } from "../config/assistant";
import type { AssistantMessageInput } from "../validators/assistant.validator";

/**
 * Client for the internal ai-assistant service.
 *
 * Security rules this file enforces:
 * - The userId always comes from the verified session (requireAuth), never
 *   from the request body.
 * - Any X-User-Id the browser sends is ignored, because this file sets its own.
 * - The service token is added here and never sent to the browser.
 * - Upstream error details are logged on the server only. The browser gets
 *   fixed, client-safe messages.
 */

export type AssistantServiceErrorCode =
  | "ASSISTANT_DISABLED"
  | "ASSISTANT_NOT_CONFIGURED"
  | "ASSISTANT_UNAVAILABLE"
  | "ASSISTANT_TIMEOUT"
  | "ASSISTANT_RATE_LIMITED"
  | "ASSISTANT_REJECTED"
  | "CONVERSATION_NOT_FOUND"
  | "ASSISTANT_BAD_RESPONSE";

export class AssistantServiceError extends Error {
  readonly code: AssistantServiceErrorCode;
  readonly status: number;
  readonly publicMessage: string;
  readonly retryAfterSec?: number;

  constructor(
    code: AssistantServiceErrorCode,
    status: number,
    publicMessage: string,
    retryAfterSec?: number,
  ) {
    super(code);
    this.name = "AssistantServiceError";
    this.code = code;
    this.status = status;
    this.publicMessage = publicMessage;
    this.retryAfterSec = retryAfterSec;
  }
}

export interface AssistantReply {
  conversationId: string;
  reply: string;
}

export interface AssistantSession {
  conversationId: string;
  status: "active" | "closed";
  messages: Array<{
    id: string;
    role: "user" | "assistant";
    content: string;
    createdAt: string;
  }>;
}

const UNAVAILABLE_MESSAGE = "Assistant is temporarily unavailable.";

async function callAssistant<T>(
  userId: string,
  path: string,
  init: { method: "GET" | "POST"; body?: unknown },
): Promise<T> {
  const config = getAssistantConfig();
  console.log("[assistant] config", {
  enabled: config.enabled,
  baseUrl: config.baseUrl,
  tokenLength: config.serviceToken.length,
  timeoutMs: config.timeoutMs,
});

  if (!config.enabled) {
    throw new AssistantServiceError("ASSISTANT_DISABLED", 503, UNAVAILABLE_MESSAGE);
  }

  if (!config.baseUrl || !config.serviceToken) {
    console.error("[assistant] AI_ASSISTANT_URL or AI_ASSISTANT_SERVICE_TOKEN is not set");
    throw new AssistantServiceError("ASSISTANT_NOT_CONFIGURED", 503, UNAVAILABLE_MESSAGE);
  }

  let response: Response;

  try {
    response = await fetch(`${config.baseUrl}/api/assistant${path}`, {
      method: init.method,
      headers: {
        Authorization: `Bearer ${config.serviceToken}`,
        "X-User-Id": userId,
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(config.timeoutMs),
    });
  } catch (error) {
    const name = error instanceof Error ? error.name : "unknown";
    console.error(`[assistant] upstream request failed: ${name}`);

    if (name === "TimeoutError" || name === "AbortError") {
      throw new AssistantServiceError(
        "ASSISTANT_TIMEOUT",
        503,
        "The assistant took too long to respond. Please try again.",
      );
    }

    throw new AssistantServiceError("ASSISTANT_UNAVAILABLE", 503, UNAVAILABLE_MESSAGE);
  }

  if (response.ok) {
    try {
      return (await response.json()) as T;
    } catch {
      console.error("[assistant] upstream returned invalid JSON");
      throw new AssistantServiceError("ASSISTANT_BAD_RESPONSE", 502, "Something went wrong. Please try again.");
    }
  }

  console.error(`[assistant] upstream responded with HTTP ${response.status} for ${init.method} ${path}`);

  switch (response.status) {
    case 400:
      throw new AssistantServiceError("ASSISTANT_REJECTED", 400, "The message could not be processed.");
    case 404:
      throw new AssistantServiceError("CONVERSATION_NOT_FOUND", 404, "Conversation not found.");
    case 413:
      throw new AssistantServiceError("ASSISTANT_REJECTED", 413, "The message is too long.");
    case 429: {
      const retryAfter = Number(response.headers.get("Retry-After"));
      throw new AssistantServiceError(
        "ASSISTANT_RATE_LIMITED",
        429,
        "Too many requests. Please slow down.",
        Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : 30,
      );
    }
    case 503:
      throw new AssistantServiceError("ASSISTANT_UNAVAILABLE", 503, UNAVAILABLE_MESSAGE);
    default:
      // 401 means our service token is wrong. That is a configuration fault, not
      // something the visitor can fix, so it is reported as unavailable.
      throw new AssistantServiceError("ASSISTANT_UNAVAILABLE", 503, UNAVAILABLE_MESSAGE);
  }
}

function isAssistantReply(value: unknown): value is AssistantReply {
  const v = value as Partial<AssistantReply> | null;
  return (
    typeof v === "object" &&
    v !== null &&
    typeof v.conversationId === "string" &&
    typeof v.reply === "string"
  );
}

export async function sendAssistantMessage(
  userId: string,
  input: AssistantMessageInput,
): Promise<AssistantReply> {
  const result = await callAssistant<unknown>(userId, "/message", {
    method: "POST",
    body: input,
  });

  if (!isAssistantReply(result)) {
    console.error("[assistant] upstream reply had an unexpected shape");
    throw new AssistantServiceError("ASSISTANT_BAD_RESPONSE", 502, "Something went wrong. Please try again.");
  }

  return { conversationId: result.conversationId, reply: result.reply };
}

export async function getAssistantSession(
  userId: string,
  conversationId: string,
): Promise<AssistantSession> {
  return callAssistant<AssistantSession>(
    userId,
    `/session/${encodeURIComponent(conversationId)}`,
    { method: "GET" },
  );
}
