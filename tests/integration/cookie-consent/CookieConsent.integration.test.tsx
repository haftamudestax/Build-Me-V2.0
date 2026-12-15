import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  CookieConsent,
  CookieSettingsButton,
} from "../../../apps/web/src/components/CookieConsent";
import { buildConsentCookie } from "../../../apps/web/src/components/CookieConsent/consentCookie";
import {
  ACCEPT_ALL,
  buildRecord,
  serializeConsent,
} from "../../../apps/web/src/components/CookieConsent/consentModel";
import {
  getAnalyticsDecision,
  getConsentSnapshot,
  reloadConsentFromCookie,
} from "../../../apps/web/src/components/CookieConsent/consentStore";

const { mockTrackEvent } = vi.hoisted(() => ({ mockTrackEvent: vi.fn() }));

vi.mock(
  "../../../apps/web/src/components/GetQuickWins/ownershipAudit/analytics",
  () => ({ trackEvent: mockTrackEvent }),
);

function clearCookie(): void {
  document.cookie = "bm_consent=; Max-Age=0; Path=/";
  reloadConsentFromCookie();
}

function saveCookie(overrides: Record<string, unknown> = {}): void {
  const record = {
    ...buildRecord(
      ACCEPT_ALL,
      "default",
      "3f1c6a52-8d1e-4b7a-9c3d-2e5f7a9b1c4d",
      new Date(),
      "1.0",
    ),
    ...overrides,
  };

  document.cookie = buildConsentCookie(JSON.stringify(record), false);
  reloadConsentFromCookie();
}

function renderConsent() {
  return render(
    <MemoryRouter>
      <CookieConsent />
      <CookieSettingsButton />
    </MemoryRouter>,
  );
}

const banner = () =>
  screen.queryByRole("region", { name: "Your cookie choices" });

describe("the cookie banner", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearCookie();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    clearCookie();
  });

  it("asks a first-time visitor, and counts that it was shown", () => {
    renderConsent();

    expect(banner()).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reject all" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Accept all" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Manage preferences" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cookie Policy" })).toHaveAttribute(
      "href",
      "/cookie-policy",
    );

    expect(mockTrackEvent).toHaveBeenCalledWith(
      "cookie_consent.banner_shown",
      { reason: "first_visit", policyVersion: "1.0" },
      "cookie_consent",
    );
    expect(getAnalyticsDecision()).toBe("undecided");
  });

  it("rejects everything with one click, and remembers it", () => {
    renderConsent();

    fireEvent.click(screen.getByRole("button", { name: "Reject all" }));

    expect(banner()).not.toBeInTheDocument();
    expect(getAnalyticsDecision()).toBe("denied");
    expect(getConsentSnapshot()).toMatchObject({
      analytics: false,
      push: false,
    });
    expect(document.cookie).toContain("bm_consent=");

    expect(mockTrackEvent).toHaveBeenCalledWith(
      "cookie_consent.rejected_all",
      expect.objectContaining({
        source: "banner",
        analytics: false,
        push: false,
      }),
      "cookie_consent",
    );
  });

  it("accepts everything with one click", () => {
    renderConsent();

    fireEvent.click(screen.getByRole("button", { name: "Accept all" }));

    expect(banner()).not.toBeInTheDocument();
    expect(getAnalyticsDecision()).toBe("granted");

    expect(mockTrackEvent).toHaveBeenCalledWith(
      "cookie_consent.accepted_all",
      expect.objectContaining({
        source: "banner",
        analytics: true,
        push: true,
      }),
      "cookie_consent",
    );
  });

  it("lets the visitor allow analytics but not push", async () => {
    renderConsent();

    fireEvent.click(screen.getByRole("button", { name: "Manage preferences" }));
    expect(
      await screen.findByRole("dialog", { name: "Cookie preferences" }),
    ).toBeInTheDocument();

    expect(mockTrackEvent).toHaveBeenCalledWith(
      "cookie_consent.preferences_opened",
      { source: "banner" },
      "cookie_consent",
    );

    // Nothing is switched on until the visitor does it.
    expect(screen.getByLabelText("Analytics")).not.toBeChecked();
    expect(screen.getByLabelText("Push notifications")).not.toBeChecked();

    fireEvent.click(screen.getByLabelText("Analytics"));
    fireEvent.click(screen.getByRole("button", { name: "Save preferences" }));

    await waitFor(() => expect(banner()).not.toBeInTheDocument());

    expect(getAnalyticsDecision()).toBe("granted");
    expect(mockTrackEvent).toHaveBeenCalledWith(
      "cookie_consent.preferences_saved",
      expect.objectContaining({
        source: "preferences",
        analytics: true,
        push: false,
      }),
      "cookie_consent",
    );
  });

  it("does not ask again when a choice already stands", () => {
    saveCookie();

    renderConsent();

    expect(banner()).not.toBeInTheDocument();
    expect(getAnalyticsDecision()).toBe("granted");
    expect(mockTrackEvent).not.toHaveBeenCalled();
  });

  it("asks again when the policy has changed", () => {
    saveCookie({ v: "0.9" });

    renderConsent();

    expect(banner()).toBeInTheDocument();
    expect(screen.getByText(/updated our cookie policy/i)).toBeInTheDocument();
    expect(mockTrackEvent).toHaveBeenCalledWith(
      "cookie_consent.banner_shown",
      { reason: "policy_updated", policyVersion: "1.0" },
      "cookie_consent",
    );
  });

  it("ignores a tampered cookie", () => {
    document.cookie = `bm_consent=${encodeURIComponent('{"analytics":true}')}; Path=/`;
    reloadConsentFromCookie();

    renderConsent();

    expect(banner()).toBeInTheDocument();
    expect(getAnalyticsDecision()).toBe("undecided");
  });

  it("lets the visitor change their mind from the footer, starting from their choice", async () => {
    saveCookie({ analytics: true, push: false });

    renderConsent();
    fireEvent.click(screen.getByRole("button", { name: "Cookie settings" }));

    expect(
      await screen.findByRole("dialog", { name: "Cookie preferences" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Analytics")).toBeChecked();
    expect(screen.getByLabelText("Push notifications")).not.toBeChecked();

    fireEvent.click(screen.getByRole("button", { name: "Reject all" }));

    await waitFor(() => expect(getAnalyticsDecision()).toBe("denied"));
    expect(mockTrackEvent).toHaveBeenCalledWith(
      "cookie_consent.preferences_opened",
      { source: "footer" },
      "cookie_consent",
    );
  });

  it("asks the browser for notifications only when the visitor presses the button", async () => {
    const requestPermission = vi.fn().mockResolvedValue("granted");

    vi.stubGlobal(
      "Notification",
      Object.assign(vi.fn(), { permission: "default", requestPermission }),
    );

    renderConsent();

    fireEvent.click(screen.getByRole("button", { name: "Manage preferences" }));
    await screen.findByRole("dialog", { name: "Cookie preferences" });

    // Switching it on records the wish. It does not prompt.
    fireEvent.click(screen.getByLabelText("Push notifications"));
    expect(requestPermission).not.toHaveBeenCalled();

    fireEvent.click(
      await screen.findByRole("button", {
        name: "Allow notifications in your browser",
      }),
    );

    await waitFor(() => expect(requestPermission).toHaveBeenCalledTimes(1));
    expect(mockTrackEvent).toHaveBeenCalledWith(
      "cookie_consent.push_permission_changed",
      { pushPermission: "granted", policyVersion: "1.0" },
      "cookie_consent",
    );
  });

  it("explains it when the browser does not support notifications", async () => {
    renderConsent();

    fireEvent.click(screen.getByRole("button", { name: "Manage preferences" }));

    expect(
      await screen.findByText("Your browser does not support notifications."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Push notifications")).toBeDisabled();
  });
});
