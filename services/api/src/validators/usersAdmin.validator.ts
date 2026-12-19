const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ROLE_PATTERN = /^[A-Za-z0-9_ -]{1,30}$/;

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;
const MAX_OFFSET = 100_000;

export interface UsersListFilters {
  limit: number;
  offset: number;
  search?: string;
  role?: string;
}

export type UsersListQueryResult =
  | { valid: true; data: UsersListFilters }
  | { valid: false; error: string };

type TextResult = { value?: string } | { error: string };
type NumberResult = { value?: number } | { error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isValidUserId(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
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

/** GET /api/admin/users?limit&offset&search&role */
export function parseUsersListQuery(query: unknown): UsersListQueryResult {
  const input = isRecord(query) ? query : {};

  const limit = readInteger(input, "limit", 1, MAX_LIMIT);
  if ("error" in limit) {
    return { valid: false, error: limit.error };
  }

  const offset = readInteger(input, "offset", 0, MAX_OFFSET);
  if ("error" in offset) {
    return { valid: false, error: offset.error };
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

  const role = readText(
    input,
    "role",
    (value) => ROLE_PATTERN.test(value),
    "role is not valid.",
  );
  if ("error" in role) {
    return { valid: false, error: role.error };
  }

  return {
    valid: true,
    data: {
      limit: limit.value ?? DEFAULT_LIMIT,
      offset: offset.value ?? 0,
      ...(search.value ? { search: search.value } : {}),
      ...(role.value ? { role: role.value } : {}),
    },
  };
}