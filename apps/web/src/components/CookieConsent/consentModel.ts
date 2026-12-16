import { CONSENT_MAX_AGE_DAYS, POLICY_VERSION } from "./consentConfig";

export type PushPermission = "default" | "granted" | "denied" | "unsupported";
export type ConsentSource = "banner" | "preferences";
export type PreferencesOpenedFrom =
  | "banner"
  | "footer"
  | "policy_page"
  | "floating_button"
  | "push_settings";
export type BannerReason = "first_visit" | "expired" | "policy_updated";
export type StaleReason = "expired" | "policy_updated";
export type AnalyticsDecision = "granted" | "denied" | "undecided";

/** Which button the visitor pressed. */
export type ConsentAction = "accept_all" | "reject_all" | "save";

/** Cookie preferences only. Push is managed independently. */
export interface ConsentChoices {
  analytics: boolean;
}

/** What is kept in the cookie. */
export interface ConsentRecord {
  /** Policy version the choice was made under. */
  v: string;
  /** A random ID, so changes can be told apart. It identifies no one. */
  id: string;
  /** When the choice was made, as an ISO date. */
  at: string;
  analytics: boolean;
}

export const ACCEPT_ALL: ConsentChoices = { analytics: true };
export const REJECT_ALL: ConsentChoices = { analytics: false };

/** The logged event for each button. The analytics service accepts these names. */
export const CONSENT_EVENT_BY_ACTION: Record<ConsentAction, string> = {
  accept_all: "cookie_consent.accepted_all",
  reject_all: "cookie_consent.rejected_all",
  save: "cookie_consent.preferences_saved",
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const DAY_MS = 86_400_000;

export function createConsentId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  // Only a label, never a secret, so Math.random is fine here.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (character) => {
    const random = Math.floor(Math.random() * 16);
    const value = character === "x" ? random : (random & 0x3) | 0x8;

    return value.toString(16);
  });
}

export function buildRecord(
  choices: ConsentChoices,
  existingId: string | null,
  now: Date,
  version: string = POLICY_VERSION,
): ConsentRecord {
  return {
    v: version,
    id: existingId ?? createConsentId(),
    at: now.toISOString(),
    analytics: choices.analytics,
  };
}

export function serializeConsent(record: ConsentRecord): string {
  return JSON.stringify(record);
}

/**
 * Reads the cookie's value. Anything malformed or tampered with is ignored.
 * Extra fields, such as the push fields of an earlier version, are dropped.
 */
export function parseConsent(raw: string | null | undefined): ConsentRecord | null {
  if (!raw) return null;

  let value: unknown;

  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }

  if (typeof value !== "object" || value === null) return null;

  const record = value as Record<string, unknown>;

  if (typeof record.v !== "string" || record.v === "" || record.v.length > 20) {
    return null;
  }
  if (typeof record.id !== "string" || !UUID_PATTERN.test(record.id)) return null;
  if (typeof record.at !== "string" || Number.isNaN(Date.parse(record.at))) {
    return null;
  }
  if (typeof record.analytics !== "boolean") return null;

  return {
    v: record.v,
    id: record.id,
    at: record.at,
    analytics: record.analytics,
  };
}

/** Why a saved choice no longer stands, or null while it still does. */
export function staleReason(
  at: string,
  version: string,
  now: Date = new Date(),
  currentVersion: string = POLICY_VERSION,
): StaleReason | null {
  if (version !== currentVersion) return "policy_updated";

  const age = now.getTime() - Date.parse(at);

  // A date in the future cannot be trusted, so it counts as expired too.
  if (age < 0 || age >= CONSENT_MAX_AGE_DAYS * DAY_MS) return "expired";

  return null;
}

/** Why the banner must be shown, or null when the saved choice still stands. */
export function bannerReason(
  record: ConsentRecord | null,
  now: Date = new Date(),
  version: string = POLICY_VERSION,
): BannerReason | null {
  if (!record) return "first_visit";

  return staleReason(record.at, record.v, now, version);
}

export function analyticsDecisionOf(
  record: ConsentRecord | null,
  now: Date = new Date(),
  version: string = POLICY_VERSION,
): AnalyticsDecision {
  if (!record || bannerReason(record, now, version) !== null) {
    return "undecided";
  }

  return record.analytics ? "granted" : "denied";
}