import { trackEvent } from "../GetQuickWins/ownershipAudit/analytics";

/**
 * Only choices and labels go here. Consent events are always recorded, so they
 * must never carry a name, an email or anything else personal.
 */
export function trackConsentEvent(
  eventName: string,
  metadata: Record<string, unknown> = {},
): void {
  trackEvent(eventName, metadata, "cookie_consent");
}