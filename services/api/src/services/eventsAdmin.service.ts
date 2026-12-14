import { pool } from "./bookings.service";
import { periodStart } from "./overview-days";
import type { EventsListFilters } from "../validators/eventsAdmin.validator";

interface PostgreSQLError extends Error {
  code?: string;
  table?: string;
  column?: string;
}

export interface FeatureSummary {
  feature: string;
  total: number;
  recent: number;
  uniqueVisitors: number;
  lastEventAt: Date | null;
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
  timestamp: Date;
  metadata: Record<string, unknown> | null;
}

export interface FeatureEventsResult {
  items: EventRecord[];
  total: number;
  limit: number;
  offset: number;
  /** Event names in this feature, for the filter. */
  eventNames: Array<{ name: string; total: number }>;
  eventTypes: string[];
}

interface FeatureSummaryRow {
  feature: string;
  total: number;
  recent: number;
  unique_visitors: number;
  last_event_at: Date | null;
}

interface EventRow {
  id: string | number;
  visitor_id: string;
  session_id: string | null;
  event_name: string;
  event_type: string;
  feature: string;
  journey: string | null;
  timestamp: Date;
  metadata: Record<string, unknown> | null;
}

function logEventsError(part: string, error: unknown): void {
  const databaseError = error as PostgreSQLError | null;

  console.error("[EventsAdmin] Query failed.", {
    part,
    message: error instanceof Error ? error.message : typeof error,
    code: databaseError?.code,
    table: databaseError?.table,
    column: databaseError?.column,
  });
}

/** One card for each feature: how much happened and when it last did. */
export async function getEventsSummary(days: number): Promise<EventsSummary> {
  const now = new Date();
  const start = periodStart(days, now);

  try {
    const result = await pool.query<FeatureSummaryRow>(
      `SELECT
         feature,
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE timestamp >= $1)::int AS recent,
         COUNT(DISTINCT visitor_id) FILTER (
           WHERE timestamp >= $1
         )::int AS unique_visitors,
         MAX(timestamp) AS last_event_at
       FROM events
       GROUP BY feature
       ORDER BY recent DESC, total DESC, feature`,
      [start],
    );

    return {
      period: { days, start: start.toISOString(), end: now.toISOString() },
      features: result.rows.map((row) => ({
        feature: row.feature,
        total: row.total,
        recent: row.recent,
        uniqueVisitors: row.unique_visitors,
        lastEventAt: row.last_event_at,
      })),
    };
  } catch (error) {
    logEventsError("summary", error);

    throw new Error("EVENTS_SUMMARY_FAILED", { cause: error });
  }
}

interface WhereClause {
  sql: string;
  params: unknown[];
}

/** The feature, plus whichever filters were chosen. Values are always bound. */
function buildWhere(
  feature: string,
  days: number | undefined,
  extra: { eventName?: string; eventType?: string },
): WhereClause {
  const params: unknown[] = [feature];
  const conditions = ["feature = $1"];

  // `column` is always a literal from this file, never user input.
  function add(column: string, operator: string, value: unknown): void {
    params.push(value);
    conditions.push(`${column} ${operator} $${params.length}`);
  }

  if (days !== undefined) add("timestamp", ">=", periodStart(days));
  if (extra.eventName) add("event_name", "=", extra.eventName);
  if (extra.eventType) add("event_type", "=", extra.eventType);

  return { sql: `WHERE ${conditions.join(" AND ")}`, params };
}

/** The events of one feature, newest first. */
export async function listFeatureEvents(
  feature: string,
  filters: EventsListFilters,
): Promise<FeatureEventsResult> {
  try {
    const list = buildWhere(feature, filters.days, {
      eventName: filters.eventName,
      eventType: filters.eventType,
    });

    // The filter choices ignore the event and type already chosen, so the
    // lists do not shrink to the one option that is selected.
    const facets = buildWhere(feature, filters.days, {});

    const [totalResult, rowsResult, namesResult, typesResult] =
      await Promise.all([
        pool.query<{ total: number }>(
          `SELECT COUNT(*)::int AS total FROM events ${list.sql}`,
          list.params,
        ),
        pool.query<EventRow>(
          `SELECT
             id,
             visitor_id,
             session_id,
             event_name,
             event_type,
             feature,
             journey,
             timestamp,
             metadata
           FROM events
           ${list.sql}
           ORDER BY timestamp DESC, id
           LIMIT $${list.params.length + 1}
           OFFSET $${list.params.length + 2}`,
          [...list.params, filters.limit, filters.offset],
        ),
        pool.query<{ name: string; total: number }>(
          `SELECT event_name AS name, COUNT(*)::int AS total
           FROM events
           ${facets.sql}
           GROUP BY event_name
           ORDER BY total DESC, event_name`,
          facets.params,
        ),
        pool.query<{ event_type: string }>(
          `SELECT DISTINCT event_type
           FROM events
           ${facets.sql}
           ORDER BY 1`,
          facets.params,
        ),
      ]);

    return {
      items: rowsResult.rows.map((row) => ({
        id: row.id,
        visitorId: row.visitor_id,
        sessionId: row.session_id,
        eventName: row.event_name,
        eventType: row.event_type,
        feature: row.feature,
        journey: row.journey,
        timestamp: row.timestamp,
        metadata: row.metadata,
      })),
      total: totalResult.rows[0]?.total ?? 0,
      limit: filters.limit,
      offset: filters.offset,
      eventNames: namesResult.rows,
      eventTypes: typesResult.rows.map((row) => row.event_type),
    };
  } catch (error) {
    logEventsError("list", error);

    throw new Error("EVENTS_LIST_FAILED", { cause: error });
  }
}