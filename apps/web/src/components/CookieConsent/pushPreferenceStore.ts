import {
  POLICY_VERSION,
  PUSH_PREFERENCE_CHANGED_EVENT,
  PUSH_PREFERENCE_STORAGE_KEY,
} from "./consentConfig";
import { staleReason } from "./consentModel";
import { currentPushPermission } from "./pushPermission";

interface StoredPushPreference {
  enabled: boolean;
  /** When the visitor made the choice, as an ISO date. */
  at: string;
  /** The policy version it was made under. */
  v: string;
}

function parseStored(raw: string | null): StoredPushPreference | null {
  if (!raw) return null;

  let value: unknown;

  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }

  if (typeof value !== "object" || value === null) return null;

  const stored = value as Record<string, unknown>;

  if (
    typeof stored.enabled !== "boolean" ||
    typeof stored.at !== "string" ||
    Number.isNaN(Date.parse(stored.at)) ||
    typeof stored.v !== "string" ||
    stored.v === "" ||
    stored.v.length > 20
  ) {
    return null;
  }

  return { enabled: stored.enabled, at: stored.at, v: stored.v };
}

/**
 * Whether the visitor wants notifications. A choice lapses after 12 months, or
 * when the policy changes, like the cookie choice. This only reads.
 */
export function getPushPreference(now: Date = new Date()): boolean {
  if (typeof window === "undefined") return false;

  try {
    const stored = parseStored(
      window.localStorage.getItem(PUSH_PREFERENCE_STORAGE_KEY),
    );

    if (!stored || !stored.enabled) return false;

    return staleReason(stored.at, stored.v, now) === null;
  } catch {
    return false;
  }
}

/**
 * Remembers the visitor's choice. Returns false when it could not be saved
 * (storage blocked), so the screen can say so instead of showing "on".
 */
export function savePushPreference(
  enabled: boolean,
  now: Date = new Date(),
): boolean {
  if (typeof window === "undefined") return false;

  const record: StoredPushPreference = {
    enabled,
    at: now.toISOString(),
    v: POLICY_VERSION,
  };

  try {
    window.localStorage.setItem(
      PUSH_PREFERENCE_STORAGE_KEY,
      JSON.stringify(record),
    );
  } catch {
    return false;
  }

  window.dispatchEvent(new CustomEvent(PUSH_PREFERENCE_CHANGED_EVENT));

  return true;
}

/** True only when the visitor wants notifications AND the browser allows them. */
export function pushAllowed(now: Date = new Date()): boolean {
  return getPushPreference(now) && currentPushPermission() === "granted";
}