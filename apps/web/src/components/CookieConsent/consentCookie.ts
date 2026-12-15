import { CONSENT_COOKIE_NAME, CONSENT_MAX_AGE_DAYS } from "./consentConfig";

/** The consent cookie's value from a cookie string, or null. */
export function readConsentCookie(
  source: string = typeof document === "undefined" ? "" : document.cookie,
): string | null {
  for (const part of source.split(";")) {
    const [name, ...rest] = part.trim().split("=");

    if (name === CONSENT_COOKIE_NAME) {
      try {
        return decodeURIComponent(rest.join("="));
      } catch {
        return null;
      }
    }
  }

  return null;
}

export function buildConsentCookie(value: string, secure: boolean): string {
  return [
    `${CONSENT_COOKIE_NAME}=${encodeURIComponent(value)}`,
    `Max-Age=${CONSENT_MAX_AGE_DAYS * 24 * 60 * 60}`,
    "Path=/",
    "SameSite=Lax",
    ...(secure ? ["Secure"] : []),
  ].join("; ");
}

export function writeConsentCookie(value: string): void {
  document.cookie = buildConsentCookie(
    value,
    window.location.protocol === "https:",
  );
}