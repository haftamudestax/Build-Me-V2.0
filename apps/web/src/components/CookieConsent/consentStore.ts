import { trackConsentEvent } from "./consentAnalytics";
import {
  CONSENT_CHANGED_EVENT,
  OPEN_PREFERENCES_EVENT,
  OPEN_PUSH_DIALOG_EVENT,
  POLICY_VERSION,
} from "./consentConfig";
import { readConsentCookie, writeConsentCookie } from "./consentCookie";
import {
  ACCEPT_ALL,
  CONSENT_EVENT_BY_ACTION,
  REJECT_ALL,
  analyticsDecisionOf,
  bannerReason,
  buildRecord,
  parseConsent,
  serializeConsent,
  type AnalyticsDecision,
  type BannerReason,
  type ConsentAction,
  type ConsentChoices,
  type ConsentRecord,
  type ConsentSource,
  type PreferencesOpenedFrom,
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

  return () => {
    listeners.delete(listener);
  };
}

/** The saved choice, even if it has expired. Use getBannerReason() to check. */
export function getConsentSnapshot(): ConsentRecord | null {
  return current;
}

/** Reads the cookie again. Used by tests. */
export function reloadConsentFromCookie(): void {
  current = loadFromCookie();
  notify();
}

/**
 * Picks up a choice changed in another tab. Withdrawing consent in one tab has
 * to stop analytics in all of them.
 */
function syncFromCookie(): void {
  const next = loadFromCookie();

  if (JSON.stringify(next) === JSON.stringify(current)) return;

  current = next;
  notify();
}

if (typeof window !== "undefined") {
  window.addEventListener("focus", syncFromCookie);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") syncFromCookie();
  });
}

export function getAnalyticsDecision(now: Date = new Date()): AnalyticsDecision {
  return analyticsDecisionOf(current, now);
}

export function getBannerReason(now: Date = new Date()): BannerReason | null {
  return bannerReason(current, now);
}

function decide(
  choices: ConsentChoices,
  source: ConsentSource,
  action: ConsentAction,
): ConsentRecord {
  const record = buildRecord(choices, current?.id ?? null, new Date());

  current = record;
  writeConsentCookie(serializeConsent(record));
  notify();

  // The event follows the button pressed, not where it was pressed.
  trackConsentEvent(CONSENT_EVENT_BY_ACTION[action], {
    source,
    analytics: record.analytics,
    policyVersion: record.v,
  });

  return record;
}

/** The visitor pressed Save preferences. */
export function saveChoices(
  choices: ConsentChoices,
  source: ConsentSource,
): ConsentRecord {
  return decide(choices, source, "save");
}

export function acceptAll(source: ConsentSource): ConsentRecord {
  return decide(ACCEPT_ALL, source, "accept_all");
}

export function rejectAll(source: ConsentSource): ConsentRecord {
  return decide(REJECT_ALL, source, "reject_all");
}

/** The browser's answer to its own notification question. */
export function recordPushPermission(permission: PushPermission): void {
  trackConsentEvent("cookie_consent.push_permission_changed", {
    pushPermission: permission,
    policyVersion: POLICY_VERSION,
  });
}

/**
 * The visitor turned notifications on or off. `enabled` is the saved result,
 * and `permission` is what the browser said at that moment.
 */
export function recordPushPreference(
  enabled: boolean,
  permission: PushPermission,
): void {
  trackConsentEvent("cookie_consent.push_preference_changed", {
    enabled,
    pushPermission: permission,
    policyVersion: POLICY_VERSION,
  });
}

export function openCookiePreferences(
  from: PreferencesOpenedFrom = "footer",
): void {
  trackConsentEvent("cookie_consent.preferences_opened", { source: from });

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_PREFERENCES_EVENT));
  }
}

export function openPushPreferences(): void {
  trackConsentEvent("cookie_consent.preferences_opened", {
    source: "push_settings",
  });

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_PUSH_DIALOG_EVENT));
  }
}