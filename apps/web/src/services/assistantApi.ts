/**
 * Browser client for POST /api/assistant/message.
 *
 * The Supabase access token is sent as a Bearer token. The server takes the
 * user ID from that token, so nothing identity-related is read from the body.
 * Error messages here are safe to show to visitors. Server details stay in
 * the server logs.
 */

export type AssistantErrorKind =
  | "unauthenticated"
  | "rate_limited"
  | "invalid"
  | "expired"
  | "unavailable"
  | "network";

export class AssistantRequestError extends Error {
  readonly kind: AssistantErrorKind;
  readonly retryAfterSec?: number;

  constructor(kind: AssistantErrorKind, message: string, retryAfterSec?: number) {
    super(message);
    this.name = "AssistantRequestError";
    this.kind = kind;
    this.retryAfterSec = retryAfterSec;
  }
}

export interface AssistantReply {
  conversationId: string;
  reply: string;
}

const ENDPOINT = "/api/assistant/message";
const UNAVAILABLE_MESSAGE = "The assistant is unavailable right now. Please try again later.";

function isAssistantReply(value: unknown): value is AssistantReply {
  const v = value as Partial<AssistantReply> | null | undefined;
  return (
    typeof v === "object" &&
    v !== null &&
    typeof v.conversationId === "string" &&
    typeof v.reply === "string"
  );
}

export async function sendAssistantMessage(
  message: string,
  conversationId?: string,
): Promise<AssistantReply> {
  // Loaded on demand so the Supabase client (and its env requirements) is not
  // evaluated on every page load, only when a visitor actually sends a message.
  const { supabase } = await import("../lib/supabaseClient");
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  if (!token) {
    throw new AssistantRequestError("unauthenticated", "Please sign in to use the assistant.");
  }

  let response: Response;

  try {
    response = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(conversationId ? { message, conversationId } : { message }),
    });
  } catch {
    throw new AssistantRequestError(
      "network",
      "Can't reach the assistant. Check your connection and try again.",
    );
  }

  const payload: unknown = await response.json().catch(() => null);
  const serverError =
    typeof payload === "object" && payload !== null && "error" in payload
      ? String((payload as { error: unknown }).error)
      : undefined;

  if (response.ok) {
    const body = payload as { data?: unknown } | null;
    if (body && isAssistantReply(body.data)) {
      return body.data;
    }
    throw new AssistantRequestError("unavailable", UNAVAILABLE_MESSAGE);
  }

  switch (response.status) {
    case 401:
      throw new AssistantRequestError("unauthenticated", "Your session has expired. Please sign in again.");
    case 400:
    case 413:
      throw new AssistantRequestError("invalid", serverError ?? "That message could not be sent.");
    case 404:
      throw new AssistantRequestError("expired", "That conversation has expired. Send your message again to start a new one.");
    case 429: {
      const retryAfter = Number(response.headers.get("Retry-After"));
      const seconds = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : 30;
      throw new AssistantRequestError(
        "rate_limited",
        `You're sending messages quickly. Please wait ${seconds} seconds and try again.`,
        seconds,
      );
    }
    default:
      throw new AssistantRequestError("unavailable", serverError ?? UNAVAILABLE_MESSAGE);
  }
}
