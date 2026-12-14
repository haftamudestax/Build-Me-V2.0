const FEATURE_PATTERN = /^[a-z0-9_]{1,50}$/;
const EVENT_NAME_PATTERN = /^[a-z0-9_.]{1,100}$/;
const EVENT_TYPE_PATTERN = /^[a-z_]{1,30}$/;

const DEFAULT_SUMMARY_DAYS = 30;
const MAX_DAYS = 365;
const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;
const MAX_OFFSET = 1_000_000;

export type EventsSummaryQueryResult =
  | { valid: true; days: number }
  | { valid: false; error: string };

export interface EventsListFilters {
  limit: number;
  offset: number;
  eventName?: string;
  eventType?: string;
  /** Only events from the last N days. Missing means all time. */
  days?: number;
}

export type EventsListQueryResult =
  | { valid: true; data: EventsListFilters }
  | { valid: false; error: string };

type TextResult = { value?: string } | { error: string };
type NumberResult = { value?: number } | { error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isValidFeature(value: unknown): value is string {
  return typeof value === "string" && FEATURE_PATTERN.test(value);
}

function readText(
  input: Record<string, unknown>,
  field: string,
  pattern: RegExp,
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

  if (!pattern.test(value)) {
    return { error: `${field} is not valid.` };
  }

  return { value };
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

/** GET /api/admin/events?days=30 */
export function parseEventsSummaryQuery(query: unknown): EventsSummaryQueryResult {
  const input = isRecord(query) ? query : {};

  const days = readInteger(input, "days", 1, MAX_DAYS);
  if ("error" in days) {
    return { valid: false, error: days.error };
  }

  return { valid: true, days: days.value ?? DEFAULT_SUMMARY_DAYS };
}

/** GET /api/admin/events/:feature?limit&offset&eventName&eventType&days */
export function parseEventsListQuery(query: unknown): EventsListQueryResult {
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

  const eventName = readText(input, "eventName", EVENT_NAME_PATTERN);
  if ("error" in eventName) {
    return { valid: false, error: eventName.error };
  }

  const eventType = readText(input, "eventType", EVENT_TYPE_PATTERN);
  if ("error" in eventType) {
    return { valid: false, error: eventType.error };
  }

  return {
    valid: true,
    data: {
      limit: limit.value ?? DEFAULT_LIMIT,
      offset: offset.value ?? 0,
      ...(days.value !== undefined ? { days: days.value } : {}),
      ...(eventName.value ? { eventName: eventName.value } : {}),
      ...(eventType.value ? { eventType: eventType.value } : {}),
    },
  };
}