import { EVENTS_PATH } from "../events/eventPaths";

export const ANALYTICS_PATH = "/dashboard/analytics";

export type AnalyticsTab = "analytics" | "events";

/**
 * Everything under /dashboard/analytics/events belongs to the Events tab.
 */
export function activeAnalyticsTab(pathname: string): AnalyticsTab {
  return pathname === EVENTS_PATH || pathname.startsWith(`${EVENTS_PATH}/`)
    ? "events"
    : "analytics";
}