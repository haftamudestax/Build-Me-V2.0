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
  CookieSettingsLink,
} from "../../../apps/web/src/components/CookieConsent";
import { CookieSettingsButton } from "../../../apps/web/src/components/CookieConsent/CookieSettingsButton";
import { buildConsentCookie } from "../../../apps/web/src/components/CookieConsent/consentCookie";
import {
  ACCEPT_ALL,
  buildRecord,
} from "../../../apps/web/src/components/CookieConsent/consentModel";
import {
  getAnalyticsDecision,
  getConsentSnapshot,
  reloadConsentFromCookie,
} from "../../../apps/web/src/components/CookieConsent/consentStore";

const { mockTrackEvent } = vi.hoisted(() => ({
  mockTrackEvent: vi.fn(),
}));

vi.mock(
  "../../../apps/web/src/components/GetQuickWins/ownershipAudit/analytics",
  () => ({
    trackEvent: mockTrackEvent,
  }),
);

const TEST_CONSENT_ID = "3f1c6a52-8d1e-4b7a-9c3d-2e5f7a9b1c4d";

function clearCookie(): void {
  document.cookie = "bm_consent=; Max-Age=0; Path=/";
  reloadConsentFromCookie();
}

function saveCookie(overrides: Record<string, unknown> = {}): void {
  const record = {
    ...buildRecord(ACCEPT_ALL, TEST_CONSENT_ID, new Date(), "1.0"),
    ...overrides,
  };

  document.cookie = buildConsentCookie(JSON.stringify(record), false);
  reloadConsentFromCookie();
}

function renderConsent(extra?: React.ReactNode) {
  return render(
    <MemoryRouter>
      <CookieConsent />
      {extra}
    </MemoryRouter>,
  );
}

const banner = () =>
  screen.queryByRole("region", { name: "Your cookie choices" });

const settingsButton = () =>
  screen.queryByRole("button", { name: "Cookie settings" });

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

  it("asks a first-time visitor and tracks when the banner is shown", () => {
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
      {
        reason: "first_visit",
        policyVersion: "1.0",
      },
      "cookie_consent",
    );

    expect(getAnalyticsDecision()).toBe("undecided");
  });

  it("rejects optional cookies with one click and remembers the choice", () => {
    renderConsent();

    fireEvent.click(screen.getByRole("button", { name: "Reject all" }));

    expect(banner()).not.toBeInTheDocument();
    expect(getAnalyticsDecision()).toBe("denied");

    expect(getConsentSnapshot()).toMatchObject({
      analytics: false,
    });

    expect(document.cookie).toContain("bm_consent=");

    expect(mockTrackEvent).toHaveBeenCalledWith(
      "cookie_consent.rejected_all",
      expect.objectContaining({
        source: "banner",
        analytics: false,
      }),
      "cookie_consent",
    );
  });

  it("accepts optional cookies with one click", () => {
    renderConsent();

    fireEvent.click(screen.getByRole("button", { name: "Accept all" }));

    expect(banner()).not.toBeInTheDocument();
    expect(getAnalyticsDecision()).toBe("granted");

    expect(mockTrackEvent).toHaveBeenCalledWith(
      "cookie_consent.accepted_all",
      expect.objectContaining({
        source: "banner",
        analytics: true,
      }),
      "cookie_consent",
    );
  });

  it("allows the visitor to enable or disable analytics through preferences", async () => {
    renderConsent();

    fireEvent.click(screen.getByRole("button", { name: "Manage preferences" }));

    expect(
      await screen.findByRole("dialog", {
        name: "Cookie preferences",
      }),
    ).toBeInTheDocument();

    expect(mockTrackEvent).toHaveBeenCalledWith(
      "cookie_consent.preferences_opened",
      { source: "banner" },
      "cookie_consent",
    );

    // Analytics is optional and initially disabled for a first-time visitor.
    expect(screen.getByLabelText("Analytics")).not.toBeChecked();

    // Push notifications are managed separately.
    expect(
      screen.queryByLabelText("Push notifications"),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Analytics"));

    fireEvent.click(
      screen.getByRole("button", {
        name: "Save preferences",
      }),
    );

    await waitFor(() => {
      expect(banner()).not.toBeInTheDocument();
    });

    expect(getAnalyticsDecision()).toBe("granted");

    expect(mockTrackEvent).toHaveBeenCalledWith(
      "cookie_consent.preferences_saved",
      expect.objectContaining({
        source: "preferences",
        analytics: true,
      }),
      "cookie_consent",
    );
  });

  it("does not ask again when a valid consent choice already exists", () => {
    saveCookie();

    renderConsent();

    expect(banner()).not.toBeInTheDocument();
    expect(getAnalyticsDecision()).toBe("granted");
    expect(mockTrackEvent).not.toHaveBeenCalled();
  });

  it("asks again when the cookie policy version has changed", () => {
    saveCookie({ v: "0.9" });

    renderConsent();

    expect(banner()).toBeInTheDocument();

    expect(screen.getByText(/updated our cookie policy/i)).toBeInTheDocument();

    expect(mockTrackEvent).toHaveBeenCalledWith(
      "cookie_consent.banner_shown",
      {
        reason: "policy_updated",
        policyVersion: "1.0",
      },
      "cookie_consent",
    );
  });

  it("ignores a tampered consent cookie", () => {
    document.cookie = `bm_consent=${encodeURIComponent(
      '{"analytics":true}',
    )}; Path=/`;

    reloadConsentFromCookie();

    renderConsent();

    expect(banner()).toBeInTheDocument();
    expect(getAnalyticsDecision()).toBe("undecided");
  });
});

describe("the footer cookie settings button", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearCookie();
  });

  afterEach(() => {
    cleanup();
    clearCookie();
  });

  it("does not appear while the visitor still needs to make a consent decision", () => {
    renderConsent(<CookieSettingsButton />);

    expect(banner()).toBeInTheDocument();
    expect(settingsButton()).not.toBeInTheDocument();
  });

  it("appears after the visitor has made a consent choice", () => {
    renderConsent(<CookieSettingsButton />);

    fireEvent.click(screen.getByRole("button", { name: "Reject all" }));

    expect(banner()).not.toBeInTheDocument();
    expect(settingsButton()).toBeInTheDocument();

    // Cookie Settings is a footer control, not a floating button.
    expect(settingsButton()).not.toHaveStyle({
      position: "fixed",
    });
  });

  it("is available immediately for a visitor who already made a choice", () => {
    saveCookie();

    renderConsent(<CookieSettingsButton />);

    expect(settingsButton()).toBeInTheDocument();
  });

  it("opens cookie preferences from the footer and tracks the source", async () => {
    saveCookie({ analytics: true });

    renderConsent(<CookieSettingsButton />);

    fireEvent.click(screen.getByRole("button", { name: "Cookie settings" }));

    expect(
      await screen.findByRole("dialog", {
        name: "Cookie preferences",
      }),
    ).toBeInTheDocument();

    expect(screen.getByLabelText("Analytics")).toBeChecked();

    expect(
      screen.queryByLabelText("Push notifications"),
    ).not.toBeInTheDocument();

    expect(mockTrackEvent).toHaveBeenCalledWith(
      "cookie_consent.preferences_opened",
      { source: "footer" },
      "cookie_consent",
    );
  });

  it("remains available after the visitor changes their consent choice", async () => {
    saveCookie();

    renderConsent(<CookieSettingsButton />);

    fireEvent.click(screen.getByRole("button", { name: "Cookie settings" }));

    await screen.findByRole("dialog", {
      name: "Cookie preferences",
    });

    // The preferences dialog uses "Reject non-essential",
    // not the banner's "Reject all" label.
    fireEvent.click(
      screen.getByRole("button", {
        name: "Reject non-essential",
      }),
    );

    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", {
          name: "Cookie preferences",
        }),
      ).not.toBeInTheDocument();
    });

    expect(settingsButton()).toBeInTheDocument();
    expect(getAnalyticsDecision()).toBe("denied");
  });
});

describe("the inline cookie settings link", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearCookie();
    saveCookie();
  });

  afterEach(() => {
    cleanup();
    clearCookie();
  });

  it("opens preferences and tracks the page where the link was used", async () => {
    renderConsent(
      <CookieSettingsLink from="policy_page">
        Change my cookie settings
      </CookieSettingsLink>,
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Change my cookie settings",
      }),
    );

    expect(
      await screen.findByRole("dialog", {
        name: "Cookie preferences",
      }),
    ).toBeInTheDocument();

    expect(mockTrackEvent).toHaveBeenCalledWith(
      "cookie_consent.preferences_opened",
      { source: "policy_page" },
      "cookie_consent",
    );
  });
});
