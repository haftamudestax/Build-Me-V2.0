import { EVENTS_PATH } from "../events/eventPaths";
import { PRODUCTS_PATH } from "./products/productPaths";

export const ANALYTICS_PATH = "/dashboard/analytics";

export type AnalyticsTab = "analytics" | "events" | "products";

function isUnder(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/**
 * Everything under /dashboard/analytics/events belongs to the Events tab, and
 * everything under /dashboard/analytics/products to the Products tab. Any
 * other analytics page belongs to the Analytics tab.
 */
export function activeAnalyticsTab(pathname: string): AnalyticsTab {
  if (isUnder(pathname, EVENTS_PATH)) return "events";
  if (isUnder(pathname, PRODUCTS_PATH)) return "products";

  return "analytics";
}