import { CookieBanner } from "./CookieBanner";
import { CookiePreferencesDialog } from "./CookiePreferencesDialog";

export function CookieConsent() {
  return (
    <>
      <CookieBanner />
      <CookiePreferencesDialog />
    </>
  );
}
