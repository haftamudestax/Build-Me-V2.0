import { formatLabel } from "../analytics/analyticsUtils";

const FEATURE_LABELS: Record<string, string> = {
  navbar: "Navbar",
  hero: "Hero",
  delivery_project: "Delivery Project",
  mentor_me: "Mentor Me",
  coffee_with_me: "Coffee With Me",
  work_with_me: "Work With Me",
  ownership_audit: "Ownership Audit",
  ownership_toolkit: "Ownership Toolkit",
  ownership_learning_circle: "Learning Circle",
  get_quick_wins: "Get Quick Wins",
  talk_to_us: "Talk To Us",
  feedback: "Feedback",
};

const EVENT_TYPE_LABELS: Record<string, string> = {
  click: "Click",
  view: "View",
  feature_use: "Feature use",
};

const ROUTE_KEYS = new Set(["source_route", "destination_route"]);

const MAX_VALUE_LENGTH = 40;

/** "delivery_project" becomes "Delivery Project". Unknown features are tidied up. */
export function featureLabel(feature: string): string {
  return FEATURE_LABELS[feature] ?? formatLabel(feature);
}

/** Two letters for the card's badge. */
export function initialsOf(label: string): string {
  const words = label.split(/\s+/).filter(Boolean);

  if (words.length === 0) return "?";

  const letters =
    words.length > 1 ? `${words[0][0]}${words[1][0]}` : label.slice(0, 2);

  return letters.toUpperCase();
}

/** "hero.viewed" becomes "Viewed". The feature is already known from the page. */
export function eventLabel(eventName: string): string {
  const dot = eventName.indexOf(".");

  return formatLabel(dot >= 0 ? eventName.slice(dot + 1) : eventName);
}

export function eventTypeLabel(eventType: string): string {
  return EVENT_TYPE_LABELS[eventType] ?? formatLabel(eventType);
}

function formatMetadataValue(value: unknown): string {
  if (Array.isArray(value)) return value.map(formatMetadataValue).join(", ");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object" && value !== null) return JSON.stringify(value);

  return String(value);
}

function truncate(text: string): string {
  return text.length > MAX_VALUE_LENGTH
    ? `${text.slice(0, MAX_VALUE_LENGTH - 1)}…`
    : text;
}

/** A short summary of what an event carried, for the table. */
export function describeMetadata(
  metadata: Record<string, unknown> | null,
  max = 4,
): string {
  const entries = Object.entries(metadata ?? {}).filter(
    ([key, value]) =>
      !ROUTE_KEYS.has(key) &&
      value !== null &&
      value !== undefined &&
      value !== "",
  );

  if (entries.length === 0) return "—";

  const shown = entries
    .slice(0, max)
    .map(
      ([key, value]) =>
        `${formatLabel(key)}: ${truncate(formatMetadataValue(value))}`,
    );

  const hidden = entries.length - shown.length;

  return hidden > 0
    ? `${shown.join(" · ")} · +${hidden} more`
    : shown.join(" · ");
}

/** The page the visitor was on, when the event recorded one. */
export function pageOf(metadata: Record<string, unknown> | null): string | null {
  const route = metadata?.source_route;

  return typeof route === "string" && route ? route : null;
}