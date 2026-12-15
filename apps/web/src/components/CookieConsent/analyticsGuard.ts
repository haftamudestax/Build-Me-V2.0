import { CONSENT_EVENT_PREFIX } from "./consentConfig";

export interface GuardOptions {
  /** The analytics service's address, such as https://analytics.example.com */
  analyticsBaseUrl: string;
  isAnalyticsAllowed: () => boolean;
  /** Where to install the guard. Defaults to window. */
  target?: { fetch: typeof fetch };
}

function urlOf(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;

  return input.url;
}

function methodOf(input: RequestInfo | URL, init?: RequestInit): string {
  const fromInit = init?.method;

  if (fromInit) return fromInit.toUpperCase();
  if (typeof input === "object" && "method" in input) {
    return input.method.toUpperCase();
  }

  return "GET";
}

function isConsentEventBody(body: unknown): boolean {
  if (typeof body !== "string") return false;

  try {
    const parsed = JSON.parse(body) as { eventName?: unknown };

    return (
      typeof parsed.eventName === "string" &&
      parsed.eventName.startsWith(CONSENT_EVENT_PREFIX)
    );
  } catch {
    return false;
  }
}

function sameEndpoint(url: string, endpoint: string): boolean {
  try {
    const base = typeof window === "undefined" ? undefined : window.location.href;
    const left = new URL(url, base);
    const right = new URL(endpoint, base);

    return (
      left.origin === right.origin &&
      left.pathname.replace(/\/+$/, "") === right.pathname.replace(/\/+$/, "")
    );
  } catch {
    return false;
  }
}

/**
 * Stops usage events from being sent unless the visitor allowed analytics.
 * Consent decisions are always let through, because they are the record of
 * what the visitor agreed to. Returns a function that removes the guard.
 */
export function installAnalyticsConsentGuard(options: GuardOptions): () => void {
  const target = options.target ?? window;
  const original = target.fetch;
  const eventsUrl = `${options.analyticsBaseUrl.replace(/\/+$/, "")}/api/events`;

  target.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const blocked =
      methodOf(input, init) === "POST" &&
      sameEndpoint(urlOf(input), eventsUrl) &&
      !options.isAnalyticsAllowed() &&
      !isConsentEventBody(init?.body);

    if (blocked) {
      return Promise.resolve(
        new Response(JSON.stringify({ skipped: "no analytics consent" }), {
          status: 202,
          headers: { "Content-Type": "application/json" },
        }),
      );
    }

    return original.call(target, input, init);
  };

  return () => {
    target.fetch = original;
  };
}