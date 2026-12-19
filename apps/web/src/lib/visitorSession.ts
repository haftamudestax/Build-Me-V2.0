import { configureNavAnalytics } from "@build-me/ui/navbar";
import { configureAnalytics, getAnalyticsConfig } from "@build-me/utils";

export interface VisitorSession {
  visitorId: string;
  sessionId: string;
}

const REGISTER_TIMEOUT_MS = 8_000;

/** The analytics service's address, without a trailing slash. Empty when not set. */
export function analyticsBaseUrl(): string {
  return (import.meta.env.VITE_ANALYTICS_URL ?? "").trim().replace(/\/+$/, "");
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

/** Registers the visitor and makes the IDs available to the whole site. */
export async function registerVisitorSession(
  baseUrl: string,
  fetchImpl: typeof fetch = fetch,
): Promise<VisitorSession> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REGISTER_TIMEOUT_MS);

  try {
    const response = await fetchImpl(`${baseUrl}/api/visitors`, {
      method: "POST",
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(
        `Visitor registration failed: ${response.status} ${response.statusText}`,
      );
    }

    const body = (await response.json()) as Record<string, unknown> | null;

    if (!body || !isNonEmptyString(body.visitor_id) || !isNonEmptyString(body.session_id)) {
      throw new Error(
        "Visitor registration response must contain non-empty visitor_id and session_id strings.",
      );
    }

    const session: VisitorSession = {
      visitorId: body.visitor_id,
      sessionId: body.session_id,
    };

    configureAnalytics({ baseUrl, ...session });
    configureNavAnalytics({ baseUrl, ...session });

    return session;
  } finally {
    clearTimeout(timer);
  }
}

let pending: Promise<string | null> | null = null;

/**
 * The visitor's ID, registering again now if the first attempt failed.
 * Several callers at once share one request. Returns null when it cannot.
 */
export function ensureVisitorId(): Promise<string | null> {
  const existing = getAnalyticsConfig()?.visitorId;

  if (existing) return Promise.resolve(existing);

  const baseUrl = analyticsBaseUrl();

  if (!baseUrl) return Promise.resolve(null);

  if (!pending) {
    pending = registerVisitorSession(baseUrl)
      .then((session) => session.visitorId)
      .catch((error: unknown) => {
        console.error("[Analytics] Visitor registration retry failed.", { error });

        return null;
      })
      .finally(() => {
        pending = null;
      });
  }

  return pending;
}