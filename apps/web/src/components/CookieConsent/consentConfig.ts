/** Change this when the policy changes in a way visitors should agree to again. */
export const POLICY_VERSION = "1.0";
export const POLICY_LAST_UPDATED = "14 December 2026";

export const CONSENT_COOKIE_NAME = "bm_consent";
export const CONSENT_MAX_AGE_DAYS = 365;

export const CONSENT_CHANGED_EVENT = "build-me:consent-changed";
export const OPEN_PREFERENCES_EVENT = "build-me:open-cookie-preferences";

/**
 * Events with this prefix are the record of what a visitor agreed to. They are
 * always recorded, whatever the visitor chose.
 */
export const CONSENT_EVENT_PREFIX = "cookie_consent.";

export type CategoryId = "necessary" | "analytics" | "push";

export interface CategoryInfo {
  id: CategoryId;
  label: string;
  description: string;
  /** Required categories are always on and cannot be switched off. */
  required: boolean;
}

export const CATEGORIES: readonly CategoryInfo[] = [
  {
    id: "necessary",
    label: "Strictly necessary",
    required: true,
    description:
      "Needed for the site to work and to remember your cookie choices. These cannot be switched off.",
  },
  {
    id: "analytics",
    label: "Analytics",
    required: false,
    description:
      "Lets us count visits and see which parts of the site are used, so we can improve it. It is linked to an anonymous visitor ID, never to your name or email.",
  },
  {
    id: "push",
    label: "Push notifications",
    required: false,
    description:
      "Lets us send you notifications in your browser. Nothing is sent unless you also allow notifications in your browser.",
  },
];

export interface InventoryItem {
  name: string;
  kind: string;
  purpose: string;
  category: CategoryId;
  duration: string;
}

/**
 * Everything the Cookie Policy page lists. Keep it true: if the site starts
 * storing something new, add a row here.
 */
export const INVENTORY: readonly InventoryItem[] = [
  {
    name: CONSENT_COOKIE_NAME,
    kind: "Cookie",
    purpose:
      "Remembers the choices you make here, so we do not ask on every visit.",
    category: "necessary",
    duration: "12 months",
  },
  // Check this row against how configureAnalytics keeps the IDs on your side.
  {
    name: "Visitor and session ID",
    kind: "Anonymous ID",
    purpose:
      "Links the messages, feedback and requests you send to your visit. It holds no name or email.",
    category: "necessary",
    duration: "Your visit",
  },
  {
    name: "Usage events",
    kind: "Data sent to our server",
    purpose:
      "The pages you view and the features you use, linked to your anonymous visitor ID. Sent only if you allow analytics.",
    category: "analytics",
    duration: "Kept in our analytics records",
  },
  {
    name: "Notification permission",
    kind: "Browser setting",
    purpose:
      "Your browser remembers whether you allowed notifications from this site.",
    category: "push",
    duration: "Until you change it in your browser",
  },
];