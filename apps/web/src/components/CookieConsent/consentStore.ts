
import { trackConsentEvent } from "./consentAnalytics";
import {
  CONSENT_CHANGED_EVENT,
  OPEN_PREFERENCES_EVENT,
  POLICY_VERSION,
} from "./consentConfig";
import { readConsentCookie, writeConsentCookie } from "./consentCookie";
import {
  analyticsDecisionOf,
  bannerReason,
  buildRecord,
  parseConsent,
  serializeConsent,
  type AnalyticsDecision,
  type BannerReason,
  type ConsentChoices,
  type ConsentRecord,
  type ConsentSource,
  type PushPermission,
} from "./consentModel";

function loadFromCookie(): ConsentRecord | null {
  return typeof document === "undefined"
    ? null
    : parseConsent(readConsentCookie());
}

let current: ConsentRecord | null = loadFromCookie();

const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((listener) => listener());

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(CONSENT_CHANGED_EVENT));
  }
}

export function subscribeConsent(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getConsentSnapshot(): ConsentRecord | null {
  return current;
}

export function reloadConsentFromCookie(): void {
  current = loadFromCookie();
  notify();
}

export function getAnalyticsDecision(
  now: Date = new Date(),
): AnalyticsDecision {
  return analyticsDecisionOf(current, now);
}

export function getBannerReason(
  now: Date = new Date(),
): BannerReason | null {
  return bannerReason(current, now);
}

/** Saves analytics cookie consent only. */
export function saveChoices(
  choices: ConsentChoices,
  source: ConsentSource,
): ConsentRecord {
  const record = buildRecord(
    choices,
    current?.id ?? null,
    new Date(),
  );

  current = record;
  writeConsentCookie(serializeConsent(record));
  notify();

  const eventName =
    source === "preferences"
      ? "cookie_consent.preferences_saved"
      : choices.analytics
        ? "cookie_consent.accepted_all"
        : "cookie_consent.rejected_all";

  trackConsentEvent(eventName, {
    source,
    analytics: record.analytics,
    policyVersion: record.v,
  });

  return record;
}

export function acceptAll(source: ConsentSource): ConsentRecord {
  return saveChoices({ analytics: true }, source);
}

export function rejectAll(source: ConsentSource): ConsentRecord {
  return saveChoices({ analytics: false }, source);
}

/** Records browser permission changes without modifying cookie consent. */
export function recordPushPermission(permission: PushPermission): void {
  trackConsentEvent("cookie_consent.push_permission_changed", {
    pushPermission: permission,
    policyVersion: POLICY_VERSION,
  });
}

export function openCookiePreferences(
  from: "banner" | "footer" | "policy_page" | "floating_button" = "footer",
): void {
  trackConsentEvent("cookie_consent.preferences_opened", {
    source: from,
  });

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_PREFERENCES_EVENT));
  }
}
