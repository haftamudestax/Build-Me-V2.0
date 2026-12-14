import { formatDateTime } from "../analytics/analyticsUtils";

export type FieldKind = "text" | "status" | "badge" | "date";

export interface ColumnSpec {
  id: string;
  header: string;
  /** Database columns tried in order. The first one the table has is used. */
  candidates: readonly string[];
  kind?: FieldKind;
}

export interface ResolvedColumn extends ColumnSpec {
  field: string;
}

export const NAME_FIELDS = [
  "name",
  "full_name",
  "requester_name",
  "contact_name",
  "customer_name",
] as const;

export const EMAIL_FIELDS = [
  "email",
  "requester_email",
  "contact_email",
  "customer_email",
] as const;

const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

/** Keeps the preferred columns the table actually has, in the preferred order. */
export function resolveColumns(
  specs: readonly ColumnSpec[],
  available: readonly string[],
): ResolvedColumn[] {
  const names = new Set(available);

  return specs.flatMap((spec) => {
    const field = spec.candidates.find((candidate) => names.has(candidate));

    return field ? [{ ...spec, field }] : [];
  });
}

export function isEmpty(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    value === "" ||
    (Array.isArray(value) && value.length === 0)
  );
}

export function isStructured(value: unknown): value is object {
  return typeof value === "object" && value !== null;
}

export function isDateTimeString(value: unknown): value is string {
  return (
    typeof value === "string" &&
    ISO_DATE_TIME.test(value) &&
    !Number.isNaN(new Date(value).getTime())
  );
}

/** The first non-empty value among the candidate fields. */
export function firstValue(
  record: Record<string, unknown>,
  candidates: readonly string[],
): unknown {
  for (const candidate of candidates) {
    const value = record[candidate];

    if (!isEmpty(value)) return value;
  }

  return undefined;
}

export function emailOf(record: Record<string, unknown>): string | null {
  const value = firstValue(record, EMAIL_FIELDS);

  return typeof value === "string" && value.includes("@") ? value : null;
}

/** One line of text for a table cell. */
export function formatValue(value: unknown): string {
  if (isEmpty(value)) return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return new Intl.NumberFormat().format(value);
  if (isDateTimeString(value)) return formatDateTime(value);
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(formatValue).join(", ");

  return JSON.stringify(value);
}