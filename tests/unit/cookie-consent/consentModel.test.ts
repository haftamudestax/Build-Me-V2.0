import { describe, expect, it } from "vitest";

import {
  buildConsentCookie,
  readConsentCookie,
} from "../../../apps/web/src/components/CookieConsent/consentCookie";

import {
  ACCEPT_ALL,
  REJECT_ALL,
  analyticsDecisionOf,
  bannerReason,
  buildRecord,
  deriveChoice,
  parseConsent,
  serializeConsent,
} from "../../../apps/web/src/components/CookieConsent/consentModel";

const now = new Date("2026-12-14T10:00:00Z");
const ID = "3f1c6a52-8d1e-4b7a-9c3d-2e5f7a9b1c4d";

const record = (overrides: Partial<ReturnType<typeof buildRecord>> = {}) => ({
  ...buildRecord(ACCEPT_ALL, ID, now, "1.0"),
  ...overrides,
});

describe("deriveChoice", () => {
  it("identifies an accepted analytics choice", () => {
    expect(deriveChoice(ACCEPT_ALL)).toBe("accept_all");
  });

  it("identifies a rejected analytics choice", () => {
    expect(deriveChoice(REJECT_ALL)).toBe("reject_all");
  });
});

describe("parseConsent", () => {
  it("round-trips a saved choice", () => {
    const saved = record();

    expect(parseConsent(serializeConsent(saved))).toEqual(saved);
  });

  it.each([
    ["nothing", null],
    ["empty text", ""],
    ["text that is not JSON", "not json"],
    ["a list", "[]"],
    [
      "a missing analytics field",
      JSON.stringify({ ...record(), analytics: undefined }),
    ],
    [
      "a non-boolean analytics choice",
      JSON.stringify({ ...record(), analytics: "yes" }),
    ],
    ["a bad id", JSON.stringify({ ...record(), id: "123" })],
    ["a bad date", JSON.stringify({ ...record(), at: "yesterday" })],
    ["an unknown permission", JSON.stringify({ ...record(), permission: "always" })],
    ["a very long version", JSON.stringify({ ...record(), v: "1".repeat(30) })],
  ])("ignores %s", (_label, raw) => {
    expect(parseConsent(raw)).toBeNull();
  });

  it("accepts a legacy record containing push fields", () => {
    const legacyRecord = {
      ...record(),
      push: true,
      permission: "default",
    };

    expect(parseConsent(JSON.stringify(legacyRecord))).toEqual(legacyRecord);
  });
});

describe("bannerReason", () => {
  it("asks on a first visit", () => {
    expect(bannerReason(null, now, "1.0")).toBe("first_visit");
  });

  it("does not ask while the choice stands", () => {
    expect(
      bannerReason(record(), new Date("2027-01-14T10:00:00Z"), "1.0"),
    ).toBeNull();
  });

  it("asks again after 12 months", () => {
    expect(
      bannerReason(record(), new Date("2027-12-14T10:00:00Z"), "1.0"),
    ).toBe("expired");
  });

  it("asks again when the policy version changes", () => {
    expect(bannerReason(record(), now, "1.1")).toBe("policy_updated");
  });

  it("does not trust a date in the future", () => {
    expect(
      bannerReason(record({ at: "2030-01-01T00:00:00.000Z" }), now, "1.0"),
    ).toBe("expired");
  });
});

describe("analyticsDecisionOf", () => {
  it("is undecided without a standing choice", () => {
    expect(analyticsDecisionOf(null, now, "1.0")).toBe("undecided");
    expect(analyticsDecisionOf(record(), now, "1.1")).toBe("undecided");
  });

  it("follows the analytics choice once decided", () => {
    expect(analyticsDecisionOf(record(), now, "1.0")).toBe("granted");

    expect(
      analyticsDecisionOf(record({ analytics: false }), now, "1.0"),
    ).toBe("denied");
  });
});

describe("the cookie", () => {
  it("is first-party, lasts 12 months and carries Secure only on https", () => {
    const secure = buildConsentCookie("{}", true);
    const plain = buildConsentCookie("{}", false);

    expect(secure).toContain("Max-Age=31536000");
    expect(secure).toContain("Path=/");
    expect(secure).toContain("SameSite=Lax");
    expect(secure).toContain("Secure");
    expect(plain).not.toContain("Secure");
  });

  it("reads back what was written, and finds it among other cookies", () => {
    const value = serializeConsent(record());
    const written = buildConsentCookie(value, false).split(";")[0];

    expect(readConsentCookie(`theme=dark; ${written}; other=1`)).toBe(value);
    expect(readConsentCookie("theme=dark")).toBeNull();
  });
});
