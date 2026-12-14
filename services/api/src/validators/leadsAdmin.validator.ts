import { isLeadSource, type LeadSource } from "../services/leadSources";

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;
const MAX_OFFSET = 1_000_000;
const MAX_DAYS = 365;
const FILTER_PATTERN = /^[A-Za-z0-9_ .-]{1,50}$/;

export interface LeadsFilters {
  limit: number;
  offset: number;
  source?: LeadSource;
  status?: string;
  origin?: string;
  search?: string;
  /** Only leads from the last N days. Missing means all time. */
  days?: number;
}

export type LeadsQueryResult =
  | { valid: true; data: LeadsFilters }
  | { valid: false; error: string };

type TextResult = { value?: string } | { error: string };
type NumberResult = { value?: number } | { error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readText(
  input: Record<string, unknown>,
  field: string,
  test: (value: string) => boolean,
  message: string,
): TextResult {
  const raw = input[field];

  if (raw === undefined || raw === "") {
    return {};
  }

  if (typeof raw !== "string") {
    return { error: `${field} must be a single value.` };
  }

  const value = raw.trim();

  if (!value) {
    return {};
  }

  return test(value) ? { value } : { error: message };
}

function readInteger(
  input: Record<string, unknown>,
  field: string,
  min: number,
  max: number,
): NumberResult {
  const raw = input[field];

  if (raw === undefined || raw === "") {
    return {};
  }

  if (typeof raw !== "string") {
    return { error: `${field} must be a single value.` };
  }

  const value = Number(raw.trim());

  if (!Number.isInteger(value) || value < min || value > max) {
    return {
      error: `${field} must be an integer between ${min} and ${max}.`,
    };
  }

  return { value };
}

/** GET /api/admin/leads?limit&offset&source&status&origin&search&days */
export function parseLeadsQuery(query: unknown): LeadsQueryResult {
  const input = isRecord(query) ? query : {};

  const limit = readInteger(input, "limit", 1, MAX_LIMIT);
  if ("error" in limit) {
    return { valid: false, error: limit.error };
  }

  const offset = readInteger(input, "offset", 0, MAX_OFFSET);
  if ("error" in offset) {
    return { valid: false, error: offset.error };
  }

  const days = readInteger(input, "days", 1, MAX_DAYS);
  if ("error" in days) {
    return { valid: false, error: days.error };
  }

  const source = readText(input, "source", isLeadSource, "source is not valid.");
  if ("error" in source) {
    return { valid: false, error: source.error };
  }

  const status = readText(
    input,
    "status",
    (value) => FILTER_PATTERN.test(value),
    "status is not valid.",
  );
  if ("error" in status) {
    return { valid: false, error: status.error };
  }

  const origin = readText(
    input,
    "origin",
    (value) => FILTER_PATTERN.test(value),
    "origin is not valid.",
  );
  if ("error" in origin) {
    return { valid: false, error: origin.error };
  }

  const search = readText(
    input,
    "search",
    (value) => value.length >= 2 && value.length <= 100,
    "search must be between 2 and 100 characters.",
  );
  if ("error" in search) {
    return { valid: false, error: search.error };
  }

  return {
    valid: true,
    data: {
      limit: limit.value ?? DEFAULT_LIMIT,
      offset: offset.value ?? 0,
      ...(days.value !== undefined ? { days: days.value } : {}),
      ...(source.value && isLeadSource(source.value)
        ? { source: source.value }
        : {}),
      ...(status.value ? { status: status.value } : {}),
      ...(origin.value ? { origin: origin.value } : {}),
      ...(search.value ? { search: search.value } : {}),
    },
  };
}