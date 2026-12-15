import { trackConsentEvent } from "./consentAnalytics";
import {
  CONSENT_CHANGED_EVENT,
  OPEN_PREFERENCES_EVENT,
  POLICY_VERSION,
} from "./consentConfig";
import { readConsentCookie, writeConsentCookie } from "./consentCookie";
import {
  ACCEPT_ALL,
  REJECT_ALL,
  analyticsDecisionOf,
  bannerReason,
  buildRecord,
  deriveChoice,
  parseConsent,
  serializeConsent,
  type AnalyticsDecision,
  type BannerReason,
  type ConsentChoice,
  type ConsentChoices,
  type ConsentRecord,
  type ConsentSource,
  type PreferencesOpenedFrom,
  type PushPermission,
} from "./consentModel";
import { currentPushPermission } from "./pushPermission";

const EVENT_BY_CHOICE: Record<ConsentChoice, string> = {
  accept_all: "cookie_consent.accepted_all",
  reject_all: "cookie_consent.rejected_all",
  custom: "cookie_consent.preferences_saved",
};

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

  return () => {
    listeners.delete(listener);
  };
}

/** The saved choice, even if it has expired. Use bannerReason() to check. */
export function getConsentSnapshot(): ConsentRecord | null {
  return current;
}

/** Reads the cookie again. Used by tests. */
export function reloadConsentFromCookie(): void {
  current = loadFromCookie();
  notify();
}

export function getAnalyticsDecision(now: Date = new Date()): AnalyticsDecision {
  return analyticsDecisionOf(current, now);
}

export function getBannerReason(now: Date = new Date()): BannerReason | null {
  return bannerReason(current, now);
}

/** True only if the visitor agreed to push AND the browser allows it. */
export function pushAllowed(now: Date = new Date()): boolean {
  return (
    current !== null &&
    bannerReason(current, now) === null &&
    current.push &&
    currentPushPermission() === "granted"
  );
}

/** Saves the visitor's choices, and records them. */
export function saveChoices(
  choices: ConsentChoices,
  source: ConsentSource,
): ConsentRecord {
  const record = buildRecord(
    choices,
    currentPushPermission(),
    current?.id ?? null,
    new Date(),
  );

  current = record;
  writeConsentCookie(serializeConsent(record));
  notify();

  trackConsentEvent(EVENT_BY_CHOICE[deriveChoice(choices)], {
    source,
    analytics: record.analytics,
    push: record.push,
    pushPermission: record.permission,
    policyVersion: record.v,
  });

  return record;
}

export function acceptAll(source: ConsentSource): ConsentRecord {
  return saveChoices(ACCEPT_ALL, source);
}

export function rejectAll(source: ConsentSource): ConsentRecord {
  return saveChoices(REJECT_ALL, source);
}

/** After the browser's own prompt. Updates the saved choice if there is one. */
export function recordPushPermission(permission: PushPermission): void {
  trackConsentEvent("cookie_consent.push_permission_changed", {
    pushPermission: permission,
    policyVersion: POLICY_VERSION,
  });

  if (current && current.permission !== permission) {
    current = { ...current, permission };
    writeConsentCookie(serializeConsent(current));
    notify();
  }
}

export function openCookiePreferences(
  from: PreferencesOpenedFrom = "footer",
): void {
  trackConsentEvent("cookie_consent.preferences_opened", { source: from });

  window.dispatchEvent(new CustomEvent(OPEN_PREFERENCES_EVENT));
}