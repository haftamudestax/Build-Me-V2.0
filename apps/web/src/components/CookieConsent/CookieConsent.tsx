import { CookieBanner } from "./CookieBanner";
import { CookiePreferencesDialog } from "./CookiePreferencesDialog";
import { CookieSettingsButton } from "./CookieSettingsButton";

/** Mount this once, high in the page. */
export function CookieConsent() {
  return (
    <>
      <CookieBanner />
      <CookieSettingsButton />
      <CookiePreferencesDialog />
    </>
  );
}
