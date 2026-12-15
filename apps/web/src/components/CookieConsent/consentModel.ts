import { CONSENT_MAX_AGE_DAYS, POLICY_VERSION } from "./consentConfig";

export type PushPermission = "default" | "granted" | "denied" | "unsupported";
export type ConsentChoice = "accept_all" | "reject_all" | "custom";
export type ConsentSource = "banner" | "preferences";
export type PreferencesOpenedFrom =
  | "banner"
  | "footer"
  | "policy_page"
  | "floating_button";
export type BannerReason = "first_visit" | "expired" | "policy_updated";
export type AnalyticsDecision = "granted" | "denied" | "undecided";

export interface ConsentChoices {
  analytics: boolean;
  push: boolean;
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
  push: boolean;
  /** The browser's notification permission when the choice was saved. */
  permission: PushPermission;
}

export const ACCEPT_ALL: ConsentChoices = { analytics: true, push: true };
export const REJECT_ALL: ConsentChoices = { analytics: false, push: false };

const PERMISSIONS: readonly PushPermission[] = [
  "default",
  "granted",
  "denied",
  "unsupported",
];



const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const DAY_MS = 86_400_000;

export function deriveChoice(choices: ConsentChoices): ConsentChoice {
  if (choices.analytics && choices.push) return "accept_all";
  if (!choices.analytics && !choices.push) return "reject_all";

  return "custom";
}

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
  permission: PushPermission,
  existingId: string | null,
  now: Date,
  version: string = POLICY_VERSION,
): ConsentRecord {
  return {
    v: version,
    id: existingId ?? createConsentId(),
    at: now.toISOString(),
    analytics: choices.analytics,
    push: choices.push,
    permission,
  };
}

export function serializeConsent(record: ConsentRecord): string {
  return JSON.stringify(record);
}

/** Reads the cookie's value. Anything malformed or tampered with is ignored. */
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
  if (typeof record.analytics !== "boolean" || typeof record.push !== "boolean") {
    return null;
  }
  if (
    typeof record.permission !== "string" ||
    !PERMISSIONS.includes(record.permission as PushPermission)
  ) {
    return null;
  }

  return {
    v: record.v,
    id: record.id,
    at: record.at,
    analytics: record.analytics,
    push: record.push,
    permission: record.permission as PushPermission,
  };
}

/** Why the banner must be shown, or null when the saved choice still stands. */
export function bannerReason(
  record: ConsentRecord | null,
  now: Date = new Date(),
  version: string = POLICY_VERSION,
): BannerReason | null {
  if (!record) return "first_visit";
  if (record.v !== version) return "policy_updated";

  const age = now.getTime() - Date.parse(record.at);

  // A date in the future cannot be trusted, so it counts as expired too.
  if (age < 0 || age >= CONSENT_MAX_AGE_DAYS * DAY_MS) return "expired";

  return null;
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