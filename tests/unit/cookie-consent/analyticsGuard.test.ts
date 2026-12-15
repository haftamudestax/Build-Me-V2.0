import { describe, expect, it, vi } from "vitest";

import { installAnalyticsConsentGuard } from "../../../apps/web/src/components/CookieConsent/analyticsGuard";

const BASE = "https://analytics.test";

function setup(allowed: boolean) {
  const original = vi.fn(async () => new Response("{}", { status: 200 }));
  const target = { fetch: original as unknown as typeof fetch };
  const uninstall = installAnalyticsConsentGuard({
    analyticsBaseUrl: `${BASE}/`,
    isAnalyticsAllowed: () => allowed,
    target,
  });

  return { original, target, uninstall };
}

const usage = JSON.stringify({ eventName: "hero.viewed" });
const consent = JSON.stringify({ eventName: "cookie_consent.rejected_all" });

describe("installAnalyticsConsentGuard", () => {
  it("blocks usage events without consent, and says so politely", async () => {
    const { original, target } = setup(false);

    const response = await target.fetch(`${BASE}/api/events`, {
      method: "POST",
      body: usage,
    });

    expect(response.status).toBe(202);
    expect(original).not.toHaveBeenCalled();
  });

  it("sends usage events once analytics is allowed", async () => {
    const { original, target } = setup(true);

    await target.fetch(`${BASE}/api/events`, { method: "POST", body: usage });

    expect(original).toHaveBeenCalledTimes(1);
  });

  it("always lets consent decisions through", async () => {
    const { original, target } = setup(false);

    await target.fetch(`${BASE}/api/events`, { method: "POST", body: consent });

    expect(original).toHaveBeenCalledTimes(1);
  });

  it("does not let a body that cannot be read pass as a consent event", async () => {
    const { original, target } = setup(false);

    await target.fetch(`${BASE}/api/events`, {
      method: "POST",
      body: new Blob([consent]),
    });

    expect(original).not.toHaveBeenCalled();
  });

  it("leaves every other request alone", async () => {
    const { original, target } = setup(false);

    await target.fetch(`${BASE}/api/visitors`, { method: "POST" });
    await target.fetch(`${BASE}/api/events`, { method: "GET" });
    await target.fetch("https://other.test/api/events", {
      method: "POST",
      body: usage,
    });
    await target.fetch("/api/feedback", { method: "POST", body: "{}" });

    expect(original).toHaveBeenCalledTimes(4);
  });

  it("is removed again by the function it returns", async () => {
    const { original, target, uninstall } = setup(false);

    uninstall();
    await target.fetch(`${BASE}/api/events`, { method: "POST", body: usage });

    expect(target.fetch).toBe(original);
    expect(original).toHaveBeenCalledTimes(1);
  });
});