import { pool } from "./bookings.service";
import { buildDayKeys, periodStart, seriesByDay } from "./overview-days";

interface PostgreSQLError extends Error {
  code?: string;
  table?: string;
  column?: string;
}

export interface OverviewCount {
  total: number | null;
  recent: number | null;
}

export interface DashboardOverview {
  period: { days: number; start: string; end: string };
  cards: {
    visitors: OverviewCount;
    events: OverviewCount;
    feedback: OverviewCount & { open: number | null };
    bookings: OverviewCount;
    leads: OverviewCount;
    users: OverviewCount;
  };
  daily: Array<{
    day: string;
    events: number;
    visitors: number;
    feedback: number;
    bookings: number;
    leads: number;
  }>;
  feedbackByStatus: Record<string, number>;
  /** Parts that could not be loaded, so the page can say so. */
  unavailable: string[];
}

interface DayRow {
  day: string;
  total: number;
}

interface EventsSummary {
  total: number;
  recent: number;
  activeVisitors: number;
}

interface EventsDayRow {
  day: string;
  events: number;
  visitors: number;
}

interface FeedbackSummary {
  total: number;
  recent: number;
  open: number;
}

// The tables and columns below are fixed names in this file, never user input.
// If your users live somewhere other than `profiles`, change this.
const USERS_TABLE = "profiles";

// Everything the Leads page lists: Get Quick Wins, Referrals and Talk To Us.
const LEAD_TABLES = ["leads", "referrals", "talk_to_us_messages"] as const;

const EMPTY_COUNT: OverviewCount = { total: null, recent: null };

/** Logs where a query failed, without logging any values. */
function logOverviewError(part: string, error: unknown): void {
  const databaseError = error as PostgreSQLError | null;

  console.error("[Overview] Query failed.", {
    part,
    message: error instanceof Error ? error.message : typeof error,
    code: databaseError?.code,
    table: databaseError?.table,
    column: databaseError?.column,
  });
}

/** Total and "since the start of the period" in one query for a table. */
async function countWithRecent(
  table: string,
  column: string,
  start: Date,
): Promise<OverviewCount> {
  try {
    const result = await pool.query<{ total: number; recent: number }>(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE ${column} >= $1)::int AS recent
       FROM ${table}`,
      [start],
    );

    return {
      total: result.rows[0]?.total ?? 0,
      recent: result.rows[0]?.recent ?? 0,
    };
  } catch (error) {
    // Most likely the table has no column of that name. Keep the total.
    logOverviewError(`${table}.recent`, error);
  }

  const result = await pool.query<{ total: number }>(
    `SELECT COUNT(*)::int AS total FROM ${table}`,
  );

  return { total: result.rows[0]?.total ?? 0, recent: null };
}

async function dailyRows(
  table: string,
  column: string,
  start: Date,
): Promise<DayRow[]> {
  const result = await pool.query<DayRow>(
    `SELECT
       to_char(${column} AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day,
       COUNT(*)::int AS total
     FROM ${table}
     WHERE ${column} >= $1
     GROUP BY 1`,
    [start],
  );

  return result.rows;
}

/** Quick Wins, Referrals and Talk To Us added together. */
async function leadsCount(start: Date): Promise<OverviewCount> {
  const settled = await Promise.allSettled(
    LEAD_TABLES.map((table) => countWithRecent(table, "created_at", start)),
  );

  const counts = settled.flatMap((result) =>
    result.status === "fulfilled" ? [result.value] : [],
  );

  if (counts.length === 0) {
    throw new Error("No lead table could be read.");
  }

  const sum = (key: "total" | "recent"): number | null => {
    const values = counts.map((count) => count[key]);

    return values.some((value) => value === null)
      ? null
      : values.reduce<number>((all, value) => all + (value ?? 0), 0);
  };

  return { total: sum("total"), recent: sum("recent") };
}

async function leadsDaily(start: Date): Promise<DayRow[]> {
  const settled = await Promise.allSettled(
    LEAD_TABLES.map((table) => dailyRows(table, "created_at", start)),
  );

  const totals = new Map<string, number>();

  for (const result of settled) {
    if (result.status !== "fulfilled") continue;

    for (const row of result.value) {
      totals.set(row.day, (totals.get(row.day) ?? 0) + row.total);
    }
  }

  return [...totals].map(([day, total]) => ({ day, total }));
}

async function visitorsTotal(): Promise<number> {
  const result = await pool.query<{ total: number }>(
    "SELECT COUNT(*)::int AS total FROM visitors",
  );

  return result.rows[0]?.total ?? 0;
}

async function eventsSummary(start: Date): Promise<EventsSummary> {
  const result = await pool.query<{
    total: number;
    recent: number;
    active_visitors: number;
  }>(
    `SELECT
       COUNT(*)::int AS total,
       COUNT(*) FILTER (WHERE timestamp >= $1)::int AS recent,
       COUNT(DISTINCT visitor_id) FILTER (
         WHERE timestamp >= $1
       )::int AS active_visitors
     FROM events`,
    [start],
  );

  const row = result.rows[0];

  return {
    total: row?.total ?? 0,
    recent: row?.recent ?? 0,
    activeVisitors: row?.active_visitors ?? 0,
  };
}

async function eventsDaily(start: Date): Promise<EventsDayRow[]> {
  const result = await pool.query<EventsDayRow>(
    `SELECT
       to_char(timestamp AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day,
       COUNT(*)::int AS events,
       COUNT(DISTINCT visitor_id)::int AS visitors
     FROM events
     WHERE timestamp >= $1
     GROUP BY 1`,
    [start],
  );

  return result.rows;
}

async function feedbackSummary(start: Date): Promise<FeedbackSummary> {
  const result = await pool.query<FeedbackSummary>(
    `SELECT
       COUNT(*)::int AS total,
       COUNT(*) FILTER (WHERE created_at >= $1)::int AS recent,
       COUNT(*) FILTER (WHERE status = 'submitted')::int AS open
     FROM feedback`,
    [start],
  );

  return result.rows[0] ?? { total: 0, recent: 0, open: 0 };
}

async function feedbackStatuses(): Promise<Record<string, number>> {
  const result = await pool.query<{ status: string; total: number }>(
    `SELECT status, COUNT(*)::int AS total
     FROM feedback
     GROUP BY status`,
  );

  return Object.fromEntries(result.rows.map((row) => [row.status, row.total]));
}

/**
 * Every number the dashboard home page shows. Each part is loaded on its own,
 * so one failing query never takes the whole page down.
 */
export async function getDashboardOverview(
  days: number,
): Promise<DashboardOverview> {
  const now = new Date();
  const start = periodStart(days, now);
  const keys = buildDayKeys(days, now);
  const unavailable: string[] = [];

  async function attempt<T>(
    label: string,
    fallback: T,
    operation: () => Promise<T>,
  ): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      logOverviewError(label, error);
      unavailable.push(label);

      return fallback;
    }
  }

  const [
    visitors,
    events,
    eventsByDay,
    feedback,
    feedbackByStatus,
    feedbackByDay,
    bookings,
    bookingsByDay,
    leads,
    leadsByDay,
    users,
  ] = await Promise.all([
    attempt<number | null>("Analytics", null, visitorsTotal),
    attempt<EventsSummary | null>("Events", null, () => eventsSummary(start)),
    attempt<EventsDayRow[]>("Events chart", [], () => eventsDaily(start)),
    attempt<FeedbackSummary | null>("Feedbacks", null, () =>
      feedbackSummary(start),
    ),
    attempt<Record<string, number>>("Feedback status chart", {}, feedbackStatuses),
    attempt<DayRow[]>("Feedback chart", [], () =>
      dailyRows("feedback", "created_at", start),
    ),
    attempt<OverviewCount>("Bookings", EMPTY_COUNT, () =>
      countWithRecent("bookings", "created_at", start),
    ),
    attempt<DayRow[]>("Bookings chart", [], () =>
      dailyRows("bookings", "created_at", start),
    ),
    attempt<OverviewCount>("Leads", EMPTY_COUNT, () => leadsCount(start)),
    attempt<DayRow[]>("Leads chart", [], () => leadsDaily(start)),
    attempt<OverviewCount>("Users", EMPTY_COUNT, () =>
      countWithRecent(USERS_TABLE, "created_at", start),
    ),
  ]);

  const eventsByDate = new Map(eventsByDay.map((row) => [row.day, row]));
  const feedbackSeries = seriesByDay(keys, feedbackByDay);
  const bookingsSeries = seriesByDay(keys, bookingsByDay);
  const leadsSeries = seriesByDay(keys, leadsByDay);

  return {
    period: {
      days,
      start: start.toISOString(),
      end: now.toISOString(),
    },
    cards: {
      visitors: {
        total: visitors,
        recent: events?.activeVisitors ?? null,
      },
      events: {
        total: events?.total ?? null,
        recent: events?.recent ?? null,
      },
      feedback: {
        total: feedback?.total ?? null,
        recent: feedback?.recent ?? null,
        open: feedback?.open ?? null,
      },
      bookings,
      leads,
      users,
    },
    daily: keys.map((day, index) => ({
      day,
      events: eventsByDate.get(day)?.events ?? 0,
      visitors: eventsByDate.get(day)?.visitors ?? 0,
      feedback: feedbackSeries[index],
      bookings: bookingsSeries[index],
      leads: leadsSeries[index],
    })),
    feedbackByStatus,
    unavailable,
  };
}