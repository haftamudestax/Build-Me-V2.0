import { pool } from "./bookings.service";
import {
  LEAD_COLUMNS_SQL,
  LEAD_TABLES,
  buildLeadsWhere,
  buildUnifiedSql,
  type LeadColumns,
} from "./leadsAdmin.query";
import { LEAD_SOURCES, type LeadSource } from "./leadSources";
import type { LeadsFilters } from "../validators/leadsAdmin.validator";

interface PostgreSQLError extends Error {
  code?: string;
  table?: string;
  column?: string;
}

export interface LeadItem {
  /** Unique across all sources, for example "referral:3f1c...". */
  key: string;
  id: string;
  source: LeadSource;
  name: string | null;
  email: string | null;
  status: string | null;
  origin: string | null;
  context: string | null;
  message: string | null;
  reference: string | null;
  createdAt: Date | null;
  /** Every field of the original record, minus secrets. */
  details: Record<string, unknown>;
}

export interface LeadsResult {
  items: LeadItem[];
  total: number;
  limit: number;
  offset: number;
  sources: Array<{ source: LeadSource; total: number }>;
  statuses: Array<{ value: string; total: number }>;
  origins: Array<{ value: string; total: number }>;
  /** Sources whose table could not be found. */
  unavailable: LeadSource[];
}

interface LeadRow {
  source: LeadSource;
  id: string;
  name: string | null;
  email: string | null;
  status: string | null;
  origin: string | null;
  context: string | null;
  message: string | null;
  reference: string | null;
  created_at: Date | null;
  details: Record<string, unknown> | null;
}

const COLUMN_CACHE_MS = 5 * 60 * 1000;
const MAX_FACET_VALUES = 50;

const columnCache = new Map<string, { at: number; names: string[] }>();

function logLeadsError(part: string, error: unknown): void {
  const databaseError = error as PostgreSQLError | null;

  console.error("[LeadsAdmin] Query failed.", {
    part,
    message: error instanceof Error ? error.message : typeof error,
    code: databaseError?.code,
    table: databaseError?.table,
    column: databaseError?.column,
  });
}

/** The columns a table really has. Empty when the table does not exist. */
async function tableColumns(table: string): Promise<string[]> {
  const cached = columnCache.get(table);

  if (cached && Date.now() - cached.at < COLUMN_CACHE_MS) {
    return cached.names;
  }

  const result = await pool.query<{ column_name: string }>(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = 'public'
       AND table_name = $1
     ORDER BY ordinal_position`,
    [table],
  );

  const names = result.rows.map((row) => row.column_name);

  if (names.length > 0) {
    columnCache.set(table, { at: Date.now(), names });
  }

  return names;
}

async function loadColumns(): Promise<LeadColumns> {
  const [quickWins, referral, talkToUs] = await Promise.all([
    tableColumns(LEAD_TABLES.quick_wins),
    tableColumns(LEAD_TABLES.referral),
    tableColumns(LEAD_TABLES.talk_to_us),
  ]);

  return {
    quick_wins: quickWins,
    referral,
    talk_to_us: talkToUs,
  };
}

/** Leads from Get Quick Wins, Referrals and Talk To Us, newest first. */
export async function listLeads(filters: LeadsFilters): Promise<LeadsResult> {
  try {
    const columns = await loadColumns();
    const { cte, present } = buildUnifiedSql(columns);
    const unavailable = LEAD_SOURCES.filter((source) => !present.includes(source));

    if (present.length === 0) {
      return {
        items: [],
        total: 0,
        limit: filters.limit,
        offset: filters.offset,
        sources: [],
        statuses: [],
        origins: [],
        unavailable,
      };
    }

    const list = buildLeadsWhere(filters);
    const bySource = buildLeadsWhere(filters, { source: true });
    const byStatus = buildLeadsWhere(filters, { status: true }, [
      "status IS NOT NULL",
    ]);
    const byOrigin = buildLeadsWhere(filters, { origin: true }, [
      "origin IS NOT NULL",
    ]);

    const [totalResult, rowsResult, sourceRows, statusRows, originRows] =
      await Promise.all([
        pool.query<{ total: number }>(
          `${cte} SELECT COUNT(*)::int AS total FROM unified ${list.sql}`,
          list.params,
        ),
        pool.query<LeadRow>(
          `${cte}
           SELECT ${LEAD_COLUMNS_SQL}
           FROM unified
           ${list.sql}
           ORDER BY created_at DESC NULLS LAST, source, id
           LIMIT $${list.params.length + 1}
           OFFSET $${list.params.length + 2}`,
          [...list.params, filters.limit, filters.offset],
        ),
        pool.query<{ source: LeadSource; total: number }>(
          `${cte}
           SELECT source, COUNT(*)::int AS total
           FROM unified
           ${bySource.sql}
           GROUP BY source`,
          bySource.params,
        ),
        pool.query<{ value: string; total: number }>(
          `${cte}
           SELECT status AS value, COUNT(*)::int AS total
           FROM unified
           ${byStatus.sql}
           GROUP BY status
           ORDER BY total DESC, status
           LIMIT ${MAX_FACET_VALUES}`,
          byStatus.params,
        ),
        pool.query<{ value: string; total: number }>(
          `${cte}
           SELECT origin AS value, COUNT(*)::int AS total
           FROM unified
           ${byOrigin.sql}
           GROUP BY origin
           ORDER BY total DESC, origin
           LIMIT ${MAX_FACET_VALUES}`,
          byOrigin.params,
        ),
      ]);

    const sourceTotals = new Map(
      sourceRows.rows.map((row) => [row.source, row.total]),
    );

    return {
      items: rowsResult.rows.map((row) => ({
        key: `${row.source}:${row.id}`,
        id: row.id,
        source: row.source,
        name: row.name,
        email: row.email,
        status: row.status,
        origin: row.origin,
        context: row.context,
        message: row.message,
        reference: row.reference,
        createdAt: row.created_at,
        details: row.details ?? {},
      })),
      total: totalResult.rows[0]?.total ?? 0,
      limit: filters.limit,
      offset: filters.offset,
      // Every source that has a table is listed, even when it has no matches.
      sources: present.map((source) => ({
        source,
        total: sourceTotals.get(source) ?? 0,
      })),
      statuses: statusRows.rows,
      origins: originRows.rows,
      unavailable,
    };
  } catch (error) {
    logLeadsError("list", error);

    throw new Error("LEADS_LIST_FAILED", { cause: error });
  }
}