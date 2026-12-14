export const EVENTS_PATH = "/dashboard/analytics/events";

export function featureEventsPath(feature: string): string {
  return `${EVENTS_PATH}/${encodeURIComponent(feature)}`;
}