import { describe, expect, it } from "vitest";

import { buildConsentCookie, readConsentCookie } from "../../../apps/web/src/components/CookieConsent/consentCookie";
import {
  ACCEPT_ALL,
  CONSENT_EVENT_BY_ACTION,
  REJECT_ALL,
  analyticsDecisionOf,
  bannerReason,
  buildRecord,
  parseConsent,
  serializeConsent,
  staleReason,
} from "../../../apps/web/src/components/CookieConsent/consentModel";

const now = new Date("2026-12-16T10:00:00Z");
const ID = "3f1c6a52-8d1e-4b7a-9c3d-2e5f7a9b1c4d";

const record = (overrides: Record<string, unknown> = {}) => ({
  ...buildRecord(ACCEPT_ALL, ID, now, "1.0"),
  ...overrides,
});

describe("buildRecord", () => {
  it("keeps the visitor's id when there is one, and makes one when there is not", () => {
    expect(buildRecord(REJECT_ALL, ID, now, "1.0").id).toBe(ID);
    expect(buildRecord(REJECT_ALL, null, now, "1.0").id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("holds only the analytics choice", () => {
    expect(Object.keys(buildRecord(ACCEPT_ALL, ID, now, "1.0")).sort()).toEqual([
      "analytics",
      "at",
      "id",
      "v",
    ]);
  });
});

describe("the event for each button", () => {
  it("names a different event for each", () => {
    expect(CONSENT_EVENT_BY_ACTION).toEqual({
      accept_all: "cookie_consent.accepted_all",
      reject_all: "cookie_consent.rejected_all",
      save: "cookie_consent.preferences_saved",
    });
  });
});

describe("parseConsent", () => {
  it("round-trips a saved choice", () => {
    const saved = record();

    expect(parseConsent(serializeConsent(saved))).toEqual(saved);
  });

  it("drops fields from an earlier version instead of failing", () => {
    const parsed = parseConsent(
      JSON.stringify({ ...record(), push: true, permission: "granted" }),
    );

    expect(parsed).toEqual(record());
    expect(parsed).not.toHaveProperty("push");
    expect(parsed).not.toHaveProperty("permission");
  });

  it.each([
    ["nothing", null],
    ["empty text", ""],
    ["text that is not JSON", "not json"],
    ["a list", "[]"],
    ["a missing field", JSON.stringify({ ...record(), analytics: undefined })],
    ["a non-boolean choice", JSON.stringify({ ...record(), analytics: "yes" })],
    ["a bad id", JSON.stringify({ ...record(), id: "123" })],
    ["a bad date", JSON.stringify({ ...record(), at: "yesterday" })],
    ["a very long version", JSON.stringify({ ...record(), v: "1".repeat(30) })],
  ])("ignores %s", (_label, raw) => {
    expect(parseConsent(raw)).toBeNull();
  });
});

describe("staleReason", () => {
  const at = now.toISOString();

  it("is null while a choice stands", () => {
    expect(staleReason(at, "1.0", new Date("2027-01-16T10:00:00Z"), "1.0")).toBeNull();
  });

  it("lapses after 12 months, and on a policy change", () => {
    expect(staleReason(at, "1.0", new Date("2027-12-16T10:00:00Z"), "1.0")).toBe("expired");
    expect(staleReason(at, "0.9", now, "1.0")).toBe("policy_updated");
  });

  it("does not trust a date in the future", () => {
    expect(staleReason("2030-01-01T00:00:00.000Z", "1.0", now, "1.0")).toBe("expired");
  });
});

describe("bannerReason", () => {
  it("asks on a first visit, and not while the choice stands", () => {
    expect(bannerReason(null, now, "1.0")).toBe("first_visit");
    expect(bannerReason(record(), now, "1.0")).toBeNull();
  });

  it("asks again after expiry or a policy change", () => {
    expect(bannerReason(record(), new Date("2027-12-16T10:00:00Z"), "1.0")).toBe("expired");
    expect(bannerReason(record(), now, "1.1")).toBe("policy_updated");
  });
});

describe("analyticsDecisionOf", () => {
  it("is undecided without a standing choice", () => {
    expect(analyticsDecisionOf(null, now, "1.0")).toBe("undecided");
    expect(analyticsDecisionOf(record(), now, "1.1")).toBe("undecided");
  });

  it("follows the analytics choice once decided", () => {
    expect(analyticsDecisionOf(record(), now, "1.0")).toBe("granted");
    expect(analyticsDecisionOf(record({ analytics: false }), now, "1.0")).toBe("denied");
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