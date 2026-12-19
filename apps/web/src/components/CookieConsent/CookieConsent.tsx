import { CookieBanner } from "./CookieBanner";
import { CookiePreferencesDialog } from "./CookiePreferencesDialog";
import { PushNotificationDialog } from "./PushNotificationDialog";
import { PUSH_ENABLED } from "./consentConfig";

export function CookieConsent() {
  return (
    <>
      <CookieBanner />
      <CookiePreferencesDialog />
      {PUSH_ENABLED && <PushNotificationDialog />}
    </>
  );
}
