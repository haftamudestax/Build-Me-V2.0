
import { getConsentSnapshot, getBannerReason } from "./consentStore";
import { trackConsentEvent } from "./consentAnalytics";
import { currentPushPermission } from "./pushPermission";

const STORAGE_KEY = "bm_push_preference";
const MIGRATION_KEY = "bm_push_preference_migrated";

export function getPushPreference(): boolean {
  if (typeof window === "undefined") return false;

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);

    if (saved === "true") return true;
    if (saved === "false") return false;

    if (window.localStorage.getItem(MIGRATION_KEY) === "true") {
      return false;
    }

    const legacyRecord = getConsentSnapshot();

    const legacyPreference =
      legacyRecord && getBannerReason() === null
        ? legacyRecord.push === true
        : false;

    window.localStorage.setItem(STORAGE_KEY, String(legacyPreference));
    window.localStorage.setItem(MIGRATION_KEY, "true");

    return legacyPreference;
  } catch {
    return false;
  }
}

export function savePushPreference(enabled: boolean): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(STORAGE_KEY, String(enabled));
    window.localStorage.setItem(MIGRATION_KEY, "true");
  } catch {
    // Local storage may be unavailable in some browser configurations.
  }

  trackConsentEvent("cookie_consent.push_preference_changed", {
    enabled,
  });

  window.dispatchEvent(
    new CustomEvent("build-me:push-preference-changed"),
  );
}

/** Both the visitor's preference and browser permission must allow notifications. */
export function pushAllowed(): boolean {
  return getPushPreference() && currentPushPermission() === "granted";
}
