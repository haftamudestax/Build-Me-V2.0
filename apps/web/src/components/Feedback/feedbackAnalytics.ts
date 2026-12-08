import { trackEvent } from "../GetQuickWins/ownershipAudit/analytics";

/**
 * Never pass the visitor's name, email or comment text here, only counts and
 * labels.
 */
export function trackFeedback(
  eventName: string,
  metadata: Record<string, unknown> = {},
): void {
  trackEvent(eventName, metadata, "feedback");
}