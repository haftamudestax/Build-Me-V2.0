import { CookieBanner } from "./CookieBanner";
import { CookiePreferencesDialog } from "./CookiePreferencesDialog";
import { PushNotificationDialog } from "./PushNotificationDialog";

/** Mount this once, high in the page. */
export function CookieConsent() {
  return (
    <>
      <CookieBanner />
      <CookiePreferencesDialog />
      <PushNotificationDialog />
    </>
  );
}
