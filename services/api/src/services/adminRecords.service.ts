import { pool } from "./bookings.service";
import {
  buildOrderBy,
  buildWhere,
  planRecordsQuery,
  quoteIdentifier,
  type AdminTable,
} from "./adminRecords.query";
import type { AdminRecordsQuery } from "../validators/adminRecords.validator";

interface PostgreSQLError extends Error {
  code?: string;
  table?: string;
  column?: string;
}

export interface AdminRecordsResult {
  items: Array<Record<string, unknown>>;
  total: number;
  limit: number;
  offset: number;
  /** Columns in each record, in database order. */
  columns: string[];
  statusColumn: string | null;
  typeColumn: string | null;
  /** Values for the Status and Service / Source filters. */
  statuses: string[];
  types: string[];
}

const COLUMN_CACHE_MS = 5 * 60 * 1000;
const MAX_FILTER_VALUES = 50;

const columnCache = new Map<AdminTable, { at: number; names: string[] }>();

function logRecordsError(table: AdminTable, error: unknown): void {
  const databaseError = error as PostgreSQLError | null;

  console.error("[AdminRecords] Query failed.", {
    table,
    message: error instanceof Error ? error.message : typeof error,
    code: databaseError?.code,
    column: databaseError?.column,
  });
}

/** The columns a table really has, so the queries never name one that is missing. */
async function getColumnNames(table: AdminTable): Promise<string[]> {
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

async function distinctValues(
  table: AdminTable,
  column: string | null,
): Promise<string[]> {
  if (!column) return [];

  const quoted = quoteIdentifier(column);

  const result = await pool.query<{ value: string }>(
    `SELECT DISTINCT ${quoted}::text AS value
     FROM ${table}
     WHERE ${quoted} IS NOT NULL
     ORDER BY 1
     LIMIT ${MAX_FILTER_VALUES}`,
  );

  return result.rows.map((row) => row.value);
}

/** Lists bookings or leads, newest first, with filters and paging. */
export async function listAdminRecords(
  table: AdminTable,
  query: AdminRecordsQuery,
): Promise<AdminRecordsResult> {
  try {
    const names = await getColumnNames(table);

    if (names.length === 0) {
      throw new Error("ADMIN_TABLE_NOT_FOUND");
    }

    const plan = planRecordsQuery(table, names);
    const where = buildWhere(plan, query);
    const orderBy = buildOrderBy(plan);
    const select = plan.visible.map(quoteIdentifier).join(", ");
    const limitPlaceholder = `$${where.params.length + 1}`;
    const offsetPlaceholder = `$${where.params.length + 2}`;

    // `table` is one of two fixed names, never user input.
    const [totalResult, rowsResult, statuses, types] = await Promise.all([
      pool.query<{ total: number }>(
        `SELECT COUNT(*)::int AS total FROM ${table} ${where.sql}`,
        where.params,
      ),
      pool.query<Record<string, unknown>>(
        `SELECT ${select}
         FROM ${table}
         ${where.sql}
         ${orderBy}
         LIMIT ${limitPlaceholder}
         OFFSET ${offsetPlaceholder}`,
        [...where.params, query.limit, query.offset],
      ),
      distinctValues(table, plan.statusColumn),
      distinctValues(table, plan.typeColumn),
    ]);

    return {
      items: rowsResult.rows,
      total: totalResult.rows[0]?.total ?? 0,
      limit: query.limit,
      offset: query.offset,
      columns: plan.visible,
      statusColumn: plan.statusColumn,
      typeColumn: plan.typeColumn,
      statuses,
      types,
    };
  } catch (error) {
    if (error instanceof Error && error.message === "ADMIN_TABLE_NOT_FOUND") {
      throw error;
    }

    logRecordsError(table, error);

    throw new Error("ADMIN_RECORDS_FAILED", { cause: error });
  }
}