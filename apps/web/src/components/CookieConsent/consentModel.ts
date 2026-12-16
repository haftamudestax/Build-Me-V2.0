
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

/** Cookie preferences only. Push is managed independently. */
export interface ConsentChoices {
  analytics: boolean;
}

/**
 * The push and permission properties are legacy fields.
 * They are read only to migrate existing visitors to independent push storage.
 */
export interface ConsentRecord {
  v: string;
  id: string;
  at: string;
  analytics: boolean;
  push?: boolean;
  permission?: PushPermission;
}

export const ACCEPT_ALL: ConsentChoices = { analytics: true };
export const REJECT_ALL: ConsentChoices = { analytics: false };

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
  return choices.analytics ? "accept_all" : "reject_all";
}

export function createConsentId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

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

/** Reads both new records and legacy records containing push fields. */
export function parseConsent(
  raw: string | null | undefined,
): ConsentRecord | null {
  if (!raw) return null;

  let value: unknown;

  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }

  if (typeof value !== "object" || value === null) return null;

  const record = value as Record<string, unknown>;

  if (
    typeof record.v !== "string" ||
    record.v === "" ||
    record.v.length > 20
  ) {
    return null;
  }

  if (typeof record.id !== "string" || !UUID_PATTERN.test(record.id)) {
    return null;
  }

  if (
    typeof record.at !== "string" ||
    Number.isNaN(Date.parse(record.at))
  ) {
    return null;
  }

  if (typeof record.analytics !== "boolean") return null;

  if (record.push !== undefined && typeof record.push !== "boolean") {
    return null;
  }

  if (
    record.permission !== undefined &&
    (typeof record.permission !== "string" ||
      !PERMISSIONS.includes(record.permission as PushPermission))
  ) {
    return null;
  }

  return {
    v: record.v,
    id: record.id,
    at: record.at,
    analytics: record.analytics,
    ...(typeof record.push === "boolean" ? { push: record.push } : {}),
    ...(typeof record.permission === "string"
      ? { permission: record.permission as PushPermission }
      : {}),
  };
}

export function bannerReason(
  record: ConsentRecord | null,
  now: Date = new Date(),
  version: string = POLICY_VERSION,
): BannerReason | null {
  if (!record) return "first_visit";
  if (record.v !== version) return "policy_updated";

  const age = now.getTime() - Date.parse(record.at);

  if (age < 0 || age >= CONSENT_MAX_AGE_DAYS * DAY_MS) {
    return "expired";
  }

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
