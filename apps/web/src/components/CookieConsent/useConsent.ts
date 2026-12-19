import { useSyncExternalStore } from "react";

import { bannerReason, type BannerReason, type ConsentRecord } from "./consentModel";
import { getConsentSnapshot, subscribeConsent } from "./consentStore";

export function useConsent(): {
  record: ConsentRecord | null;
  reason: BannerReason | null;
  needsDecision: boolean;
} {
  const record = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    () => null,
  );

  const reason = bannerReason(record);

  return { record, reason, needsDecision: reason !== null };
}