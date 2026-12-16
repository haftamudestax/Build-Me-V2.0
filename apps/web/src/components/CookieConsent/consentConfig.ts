/** Change this when the policy changes in a way visitors should agree to again. */
export const POLICY_VERSION = "1.0";
export const POLICY_LAST_UPDATED = "14 December 2026";

export const CONSENT_COOKIE_NAME = "bm_consent";
export const CONSENT_MAX_AGE_DAYS = 365;

export const PUSH_PREFERENCE_STORAGE_KEY = "bm_push_preference";

export const CONSENT_CHANGED_EVENT = "build-me:consent-changed";
export const OPEN_PREFERENCES_EVENT = "build-me:open-cookie-preferences";
export const OPEN_PUSH_DIALOG_EVENT = "build-me:open-push-notifications";
export const PUSH_PREFERENCE_CHANGED_EVENT = "build-me:push-preference-changed";

/**
 * Events with this prefix are the record of what a visitor agreed to. They are
 * always recorded, whatever the visitor chose.
 */
export const CONSENT_EVENT_PREFIX = "cookie_consent.";

/**
 * Shows the notification settings. Set VITE_PUSH_ENABLED=false to hide them
 * until notifications can really be delivered.
 */
export const PUSH_ENABLED = import.meta.env.VITE_PUSH_ENABLED !== "false";

export type CategoryId = "necessary" | "analytics";

export interface CategoryInfo {
  id: CategoryId;
  label: string;
  description: string;
  /** Required categories are always on and cannot be switched off. */
  required: boolean;
}

/** The categories in the cookie preferences. Push has its own dialog. */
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
];

export type InventoryCategory = CategoryId | "push";

export const INVENTORY_CATEGORY_LABELS: Record<InventoryCategory, string> = {
  necessary: "Strictly necessary",
  analytics: "Analytics",
  push: "Push notifications",
};

export interface InventoryItem {
  name: string;
  kind: string;
  purpose: string;
  category: InventoryCategory;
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
  {
    name: PUSH_PREFERENCE_STORAGE_KEY,
    kind: "Browser storage",
    purpose:
      "Remembers whether you switched notifications on or off on this site.",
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