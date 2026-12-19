import { protectedApiGet } from "../../lib/protectedApi";

export interface FeatureSummary {
  feature: string;
  total: number;
  recent: number;
  uniqueVisitors: number;
  lastEventAt: string | null;
}

export interface EventsSummary {
  period: { days: number; start: string; end: string };
  features: FeatureSummary[];
}

export interface EventRecord {
  id: string | number;
  visitorId: string;
  sessionId: string | null;
  eventName: string;
  eventType: string;
  feature: string;
  journey: string | null;
  timestamp: string;
  metadata: Record<string, unknown> | null;
}

export interface FeatureEventsResult {
  items: EventRecord[];
  total: number;
  limit: number;
  offset: number;
  eventNames: Array<{ name: string; total: number }>;
  eventTypes: string[];
}

export interface FeatureEventsFilters {
  limit: number;
  offset: number;
  eventName: string;
  eventType: string;
  /** Empty means all time. */
  days: string;
}

const BASE = "/api/admin/events";

export async function fetchEventsSummary(
  days: number,
  signal: AbortSignal,
): Promise<EventsSummary> {
  const response = await protectedApiGet<{ data: EventsSummary }>(BASE, {
    query: { days },
    signal,
  });

  return response.data;
}

export async function fetchFeatureEvents(
  feature: string,
  filters: FeatureEventsFilters,
  signal: AbortSignal,
): Promise<FeatureEventsResult> {
  const response = await protectedApiGet<{ data: FeatureEventsResult }>(
    `${BASE}/${encodeURIComponent(feature)}`,
    {
      query: {
        limit: filters.limit,
        offset: filters.offset,
        eventName: filters.eventName || undefined,
        eventType: filters.eventType || undefined,
        days: filters.days || undefined,
      },
      signal,
    },
  );

  return response.data;
}