import {
  HIDDEN_COLUMN_PATTERN,
  escapeLike,
  pickFirst,
  quoteIdentifier,
  type WhereClause,
} from "./adminRecords.query";
import { LEAD_SOURCES, type LeadSource } from "./leadSources";
import { periodStart } from "./overview-days";
import type { LeadsFilters } from "../validators/leadsAdmin.validator";

export type LeadColumns = Record<LeadSource, readonly string[]>;

export interface UnifiedSql {
  /** "WITH unified AS (...)". Empty when no source has a table. */
  cte: string;
  present: LeadSource[];
}

export interface LeadsOmit {
  source?: boolean;
  status?: boolean;
  origin?: boolean;
}

type ContextBuilder = (has: (column: string) => boolean) => string | null;

interface SourceSpec {
  source: LeadSource;
  table: string;
  name: readonly string[];
  email: readonly string[];
  status: readonly string[];
  message: readonly string[];
  reference: readonly string[];
  created: readonly string[];
  /** The kind of registration, such as audit or toolkit. */
  origin: readonly string[];
  context: ContextBuilder;
}

export const LEAD_COLUMNS_SQL =
  "source, id, name, email, status, origin, context, message, reference, created_at, details";

const q = quoteIdentifier;

/** A SQL string literal. Names come from the database's own column list. */
function literal(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

const SOURCE_SPECS: Record<LeadSource, SourceSpec> = {
  quick_wins: {
    source: "quick_wins",
    table: "leads",
    name: ["name", "full_name", "requester_name", "contact_name", "customer_name"],
    email: ["email", "requester_email", "contact_email", "customer_email"],
    status: ["status"],
    message: ["message", "notes", "comments", "description", "note"],
    reference: ["reference", "reference_code"],
    created: ["created_at", "submitted_at", "timestamp"],
    origin: ["source", "type", "lead_type", "origin", "kind", "path"],
    context: (has) => {
      const column = ["organisation", "organization", "company", "company_name"].find(
        has,
      );

      return column ? `${q(column)}::text` : null;
    },
  },
  referral: {
    source: "referral",
    table: "referrals",
    name: ["referred_name"],
    email: ["referred_email"],
    status: ["status"],
    message: ["message"],
    reference: [],
    created: ["created_at"],
    origin: [],
    context: (has) => {
      const parts: string[] = [];

      if (has("referrer_name")) {
        parts.push(
          has("referrer_email")
            ? `'Referred by ' || ${q("referrer_name")}::text || ' (' || ${q("referrer_email")}::text || ')'`
            : `'Referred by ' || ${q("referrer_name")}::text`,
        );
      }

      if (has("relationship")) {
        parts.push(`${q("relationship")}::text`);
      }

      return parts.length
        ? `NULLIF(CONCAT_WS(' · ', ${parts.join(", ")}), '')`
        : null;
    },
  },
  talk_to_us: {
    source: "talk_to_us",
    table: "talk_to_us_messages",
    name: ["name"],
    email: ["email"],
    status: ["status"],
    message: ["message"],
    reference: ["reference"],
    created: ["created_at"],
    origin: [],
    context: (has) => {
      const parts: string[] = [];

      if (has("subject")) parts.push(`${q("subject")}::text`);
      if (has("sender_type")) parts.push(`INITCAP(${q("sender_type")}::text)`);

      return parts.length
        ? `NULLIF(CONCAT_WS(' · ', ${parts.join(", ")}), '')`
        : null;
    },
  },
};

/** The table each source reads from. */
export const LEAD_TABLES: Record<LeadSource, string> = {
  quick_wins: SOURCE_SPECS.quick_wins.table,
  referral: SOURCE_SPECS.referral.table,
  talk_to_us: SOURCE_SPECS.talk_to_us.table,
};

/** One SELECT that gives a table the same shape as the others. */
function sourceSelect(spec: SourceSpec, allColumns: readonly string[]): string {
  const hidden = allColumns.filter((name) => HIDDEN_COLUMN_PATTERN.test(name));
  const available = new Set(
    allColumns.filter((name) => !HIDDEN_COLUMN_PATTERN.test(name)),
  );
  const has = (column: string): boolean => available.has(column);

  const text = (candidates: readonly string[]): string => {
    const column = pickFirst(candidates, available);

    return column ? `${q(column)}::text` : "NULL::text";
  };

  const created = pickFirst(spec.created, available);

  const id = has("id")
    ? `COALESCE(${q("id")}::text, md5(t::text))`
    : "md5(t::text)";

  const details = hidden.length
    ? `to_jsonb(t) - ARRAY[${hidden.map(literal).join(", ")}]::text[]`
    : "to_jsonb(t)";

  return [
    "SELECT",
    `${literal(spec.source)}::text AS source,`,
    `${id} AS id,`,
    `${text(spec.name)} AS name,`,
    `${text(spec.email)} AS email,`,
    `${text(spec.status)} AS status,`,
    `${text(spec.origin)} AS origin,`,
    `${spec.context(has) ?? "NULL::text"} AS context,`,
    `${text(spec.message)} AS message,`,
    `${text(spec.reference)} AS reference,`,
    `${created ? `${q(created)}::timestamptz` : "NULL::timestamptz"} AS created_at,`,
    `${details} AS details`,
    `FROM ${q(spec.table)} AS t`,
  ].join(" ");
}

/** All the sources that have a table, stacked into one list. */
export function buildUnifiedSql(columns: LeadColumns): UnifiedSql {
  const present = LEAD_SOURCES.filter((source) => columns[source].length > 0);

  if (present.length === 0) {
    return { cte: "", present };
  }

  const selects = present.map((source) =>
    sourceSelect(SOURCE_SPECS[source], columns[source]),
  );

  return { cte: `WITH unified AS (${selects.join(" UNION ALL ")})`, present };
}

/**
 * The filters as a WHERE clause. Every value is bound, never written into the
 * SQL. `omit` leaves one filter out, so a filter's own choices are not narrowed
 * by what is already selected in it.
 */
export function buildLeadsWhere(
  filters: LeadsFilters,
  omit: LeadsOmit = {},
  extra: readonly string[] = [],
): WhereClause {
  const conditions: string[] = [...extra];
  const params: unknown[] = [];

  function bind(value: unknown): string {
    params.push(value);

    return `$${params.length}`;
  }

  if (filters.source && !omit.source) {
    conditions.push(`source = ${bind(filters.source)}`);
  }

  if (filters.status && !omit.status) {
    conditions.push(`status = ${bind(filters.status)}`);
  }

  if (filters.origin && !omit.origin) {
    conditions.push(`origin = ${bind(filters.origin)}`);
  }

  if (filters.days !== undefined) {
    conditions.push(`created_at >= ${bind(periodStart(filters.days))}`);
  }

  if (filters.search) {
    const term = bind(`%${escapeLike(filters.search)}%`);

    conditions.push(
      `(name ILIKE ${term} OR email ILIKE ${term} OR context ILIKE ${term} OR message ILIKE ${term} OR reference ILIKE ${term})`,
    );
  }

  return {
    sql: conditions.length ? `WHERE ${conditions.join(" AND ")}` : "",
    params,
  };
}