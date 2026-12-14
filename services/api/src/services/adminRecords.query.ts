export type AdminTable = "bookings" | "leads";

/** Columns that are never sent to the dashboard. */
export const HIDDEN_COLUMN_PATTERN = /(password|secret|token|idempotency)/i;

/** Tried in order to sort newest first. */
export const ORDER_COLUMNS = [
  "created_at",
  "submitted_at",
  "scheduled_at",
  "timestamp",
  "updated_at",
] as const;

/** Searched when they exist in the table. */
export const SEARCH_COLUMNS = [
  "name",
  "full_name",
  "requester_name",
  "contact_name",
  "customer_name",
  "email",
  "requester_email",
  "contact_email",
  "customer_email",
  "organisation",
  "organization",
  "company",
  "company_name",
  "project_title",
  "title",
  "project_name",
  "subject",
  "message",
  "description",
  "reference",
  "reference_code",
  "booking_reference",
  "phone",
  "phone_number",
] as const;

/** The column used for the Service / Source filter. The first one found wins. */
export const TYPE_COLUMNS: Record<AdminTable, readonly string[]> = {
  bookings: ["type", "path", "booking_type", "service", "kind"],
  leads: ["source", "type", "lead_type", "origin", "kind", "path"],
};

export interface RecordsPlan {
  /** Columns sent to the dashboard, in database order. */
  visible: string[];
  statusColumn: string | null;
  typeColumn: string | null;
  orderColumn: string | null;
  searchColumns: string[];
  hasId: boolean;
}

export interface RecordsFilters {
  search?: string;
  status?: string;
  type?: string;
}

export interface WhereClause {
  sql: string;
  params: unknown[];
}

export function quoteIdentifier(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}

/** Escapes % and _ so a search term is matched literally by ILIKE. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (character) => `\\${character}`);
}

export function pickFirst(
  candidates: readonly string[],
  available: ReadonlySet<string>,
): string | null {
  return candidates.find((candidate) => available.has(candidate)) ?? null;
}

export function planRecordsQuery(
  table: AdminTable,
  columnNames: readonly string[],
): RecordsPlan {
  const visible = columnNames.filter(
    (name) => !HIDDEN_COLUMN_PATTERN.test(name),
  );
  const available = new Set(visible);

  return {
    visible,
    statusColumn: available.has("status") ? "status" : null,
    typeColumn: pickFirst(TYPE_COLUMNS[table], available),
    orderColumn: pickFirst(ORDER_COLUMNS, available),
    searchColumns: SEARCH_COLUMNS.filter((column) => available.has(column)),
    hasId: available.has("id"),
  };
}

export function buildWhere(
  plan: RecordsPlan,
  filters: RecordsFilters,
): WhereClause {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.status && plan.statusColumn) {
    params.push(filters.status);
    conditions.push(
      `${quoteIdentifier(plan.statusColumn)}::text = $${params.length}`,
    );
  }

  if (filters.type && plan.typeColumn) {
    params.push(filters.type);
    conditions.push(
      `${quoteIdentifier(plan.typeColumn)}::text = $${params.length}`,
    );
  }

  if (filters.search && plan.searchColumns.length > 0) {
    params.push(`%${escapeLike(filters.search)}%`);
    const term = `$${params.length}`;

    conditions.push(
      `(${plan.searchColumns
        .map((column) => `${quoteIdentifier(column)}::text ILIKE ${term}`)
        .join(" OR ")})`,
    );
  }

  return {
    sql: conditions.length ? `WHERE ${conditions.join(" AND ")}` : "",
    params,
  };
}

export function buildOrderBy(plan: RecordsPlan): string {
  const tieBreaker = plan.hasId ? `, ${quoteIdentifier("id")}` : "";

  if (plan.orderColumn) {
    return `ORDER BY ${quoteIdentifier(plan.orderColumn)} DESC NULLS LAST${tieBreaker}`;
  }

  return plan.hasId ? `ORDER BY ${quoteIdentifier("id")}` : "";
}