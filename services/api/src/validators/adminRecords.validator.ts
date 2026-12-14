export interface AdminRecordsQuery {
  limit: number;
  offset: number;
  search?: string;
  status?: string;
  type?: string;
}

export type AdminRecordsQueryResult =
  | {
      valid: true;
      data: AdminRecordsQuery;
    }
  | {
      valid: false;
      error: string;
    };

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;
const MAX_OFFSET = 1_000_000;
const MAX_FILTER_LENGTH = 50;

// eslint-disable-next-line no-control-regex
const CONTROL_CHARACTERS = /[\u0000-\u001f]/;

type TextResult = { value?: string } | { error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readText(
  input: Record<string, unknown>,
  field: string,
  minLength: number,
  maxLength: number,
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

  if (
    value.length < minLength ||
    value.length > maxLength ||
    CONTROL_CHARACTERS.test(value)
  ) {
    return {
      error: `${field} must be between ${minLength} and ${maxLength} characters.`,
    };
  }

  return { value };
}

export function parseAdminRecordsQuery(query: unknown): AdminRecordsQueryResult {
  const input = isRecord(query) ? query : {};

  // Each result is checked where it is read, so TypeScript knows that
  // `.value` exists afterwards.
  const limitText = readText(input, "limit", 1, 5);
  if ("error" in limitText) {
    return { valid: false, error: limitText.error };
  }

  const offsetText = readText(input, "offset", 1, 8);
  if ("error" in offsetText) {
    return { valid: false, error: offsetText.error };
  }

  const search = readText(input, "search", 2, 100);
  if ("error" in search) {
    return { valid: false, error: search.error };
  }

  const status = readText(input, "status", 1, MAX_FILTER_LENGTH);
  if ("error" in status) {
    return { valid: false, error: status.error };
  }

  const type = readText(input, "type", 1, MAX_FILTER_LENGTH);
  if ("error" in type) {
    return { valid: false, error: type.error };
  }

  const limit =
    limitText.value === undefined ? DEFAULT_LIMIT : Number(limitText.value);

  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    return {
      valid: false,
      error: `limit must be an integer between 1 and ${MAX_LIMIT}.`,
    };
  }

  const offset =
    offsetText.value === undefined ? 0 : Number(offsetText.value);

  if (!Number.isInteger(offset) || offset < 0 || offset > MAX_OFFSET) {
    return { valid: false, error: "offset must be a non-negative integer." };
  }

  return {
    valid: true,
    data: {
      limit,
      offset,
      ...(search.value ? { search: search.value } : {}),
      ...(status.value ? { status: status.value } : {}),
      ...(type.value ? { type: type.value } : {}),
    },
  };
}