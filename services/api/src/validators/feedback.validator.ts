export const FEEDBACK_TYPES = [
  "nps",
  "rating",
  "issue",
  "suggestion",
  "complaint",
] as const;

export type FeedbackType =
  (typeof FEEDBACK_TYPES)[number];

export const FEEDBACK_CATEGORIES = [
  "business",
  "platforms",
  "partners",
] as const;

export type FeedbackCategory =
  (typeof FEEDBACK_CATEGORIES)[number];

export interface CreateFeedbackInput {
  visitorId: string;
  type: FeedbackType;
  idempotencyKey?: string;

  name?: string;
  email?: string;

  category?: FeedbackCategory;

  rating?: number;
  npsScore?: number;

  comments?: string;
}

export type FeedbackValidationResult =
  | {
      valid: true;
      data: CreateFeedbackInput;
    }
  | {
      valid: false;
      error: string;
    };

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9._:-]+$/;

const MAX_COMMENTS_LENGTH = 5000;

const DEFAULT_APPROVED_LIMIT = 12;
const MAX_APPROVED_LIMIT = 50;

export type ApprovedFeedbackQueryResult =
  | {
      valid: true;
      limit: number;
    }
  | {
      valid: false;
      error: string;
    };

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isOneOf<T extends readonly string[]>(
  values: T,
  value: unknown,
): value is T[number] {
  return (
    typeof value === "string" &&
    (values as readonly string[]).includes(value)
  );
}

function readOptionalString(
  input: Record<string, unknown>,
  field: string,
  maxLength: number,
  minLength = 1,
): { value?: string } | { error: string } {
  const raw = input[field];

  if (raw === undefined || raw === null || raw === "") {
    return {};
  }

  if (typeof raw !== "string") {
    return {
      error: `${field} must be a string.`,
    };
  }

  const value = raw.trim();

  if (!value) {
    return {};
  }

  if (
    value.length < minLength ||
    value.length > maxLength
  ) {
    return {
      error: `${field} must be between ${minLength} and ${maxLength} characters.`,
    };
  }

  return { value };
}

function readOptionalInteger(
  input: Record<string, unknown>,
  field: string,
  min: number,
  max: number,
): { value?: number } | { error: string } {
  const raw = input[field];

  if (raw === undefined || raw === null) {
    return {};
  }

  if (
    typeof raw !== "number" ||
    !Number.isInteger(raw) ||
    raw < min ||
    raw > max
  ) {
    return {
      error: `${field} must be an integer between ${min} and ${max}.`,
    };
  }

  return { value: raw };
}

function validateIdempotencyKey(
  value: unknown,
): { value?: string } | { error: string } {
  if (value === undefined || value === null) {
    return {};
  }

  if (
    typeof value !== "string" ||
    value.length < 8 ||
    value.length > 128 ||
    !IDEMPOTENCY_KEY_PATTERN.test(value)
  ) {
    return {
      error:
        "idempotencyKey must be 8-128 characters and contain only letters, numbers, dots, underscores, colons, or hyphens.",
    };
  }

  return { value };
}

export function validateCreateFeedback(
  body: unknown,
): FeedbackValidationResult {

  if (!isRecord(body)) {
    return {
      valid: false,
      error: "A JSON object is required.",
    };
  }


  const visitorId = body.visitorId;

  if (
    typeof visitorId !== "string" ||
    !UUID_PATTERN.test(visitorId)
  ) {
    return {
      valid: false,
      error: "visitorId must be a valid UUID.",
    };
  }


  if (!isOneOf(FEEDBACK_TYPES, body.type)) {
    return {
      valid: false,
      error: "Unsupported feedback type.",
    };
  }

  const type: FeedbackType = body.type;

  const nameResult = readOptionalString(
    body,
    "name",
    120,
    2,
  );

  if ("error" in nameResult) {
    return {
      valid: false,
      error: nameResult.error,
    };
  }


  const emailResult = readOptionalString(
    body,
    "email",
    254,
  );

  if ("error" in emailResult) {
    return {
      valid: false,
      error: emailResult.error,
    };
  }

  const name = nameResult.value;
  const email = emailResult.value;

  if (email && !EMAIL_PATTERN.test(email)) {
    return {
      valid: false,
      error: "A valid email address is required.",
    };
  }


  let category: FeedbackCategory | undefined;

  if (
    body.category !== undefined &&
    body.category !== null &&
    body.category !== ""
  ) {
    if (!isOneOf(FEEDBACK_CATEGORIES, body.category)) {
      return {
        valid: false,
        error: "Unsupported feedback category.",
      };
    }

    category = body.category;
  }


  const ratingResult = readOptionalInteger(
    body,
    "rating",
    1,
    5,
  );

  if ("error" in ratingResult) {
    return {
      valid: false,
      error: ratingResult.error,
    };
  }


  const npsResult = readOptionalInteger(
    body,
    "npsScore",
    0,
    10,
  );

  if ("error" in npsResult) {
    return {
      valid: false,
      error: npsResult.error,
    };
  }

  // 9. Validate optional comments.

  const commentsResult = readOptionalString(
    body,
    "comments",
    MAX_COMMENTS_LENGTH,
  );

  if ("error" in commentsResult) {
    return {
      valid: false,
      error: commentsResult.error,
    };
  }

  const comments = commentsResult.value;


  switch (type) {
    case "nps": {
      if (npsResult.value === undefined) {
        return {
          valid: false,
          error: "An NPS score between 0 and 10 is required.",
        };
      }

      if (ratingResult.value !== undefined) {
        return {
          valid: false,
          error: "NPS feedback cannot contain a service rating.",
        };
      }

      break;
    }

    case "rating": {
      if (ratingResult.value === undefined) {
        return {
          valid: false,
          error: "A service rating between 1 and 5 is required.",
        };
      }

      if (npsResult.value !== undefined) {
        return {
          valid: false,
          error: "Rating feedback cannot contain an NPS score.",
        };
      }

      break;
    }

    case "issue":
    case "suggestion":
    case "complaint": {
      if (!comments) {
        const labels: Record<
          "issue" | "suggestion" | "complaint",
          string
        > = {
          issue: "An issue description",
          suggestion: "A suggestion",
          complaint: "A complaint description",
        };

        return {
          valid: false,
          error: `${labels[type]} is required.`,
        };
      }

      if (
        ratingResult.value !== undefined ||
        npsResult.value !== undefined
      ) {
        return {
          valid: false,
          error: "Text feedback cannot contain rating scores.",
        };
      }

      break;
    }
  }

  const idempotencyResult = validateIdempotencyKey(
    body.idempotencyKey,
  );

  if ("error" in idempotencyResult) {
    return {
      valid: false,
      error: idempotencyResult.error,
    };
  }

  return {
    valid: true,
    data: {
      visitorId,
      type,

      ...(idempotencyResult.value
        ? { idempotencyKey: idempotencyResult.value }
        : {}),

      ...(name ? { name } : {}),

      ...(email ? { email } : {}),

      ...(category ? { category } : {}),

      ...(ratingResult.value !== undefined
        ? { rating: ratingResult.value }
        : {}),

      ...(npsResult.value !== undefined
        ? { npsScore: npsResult.value }
        : {}),

      ...(comments ? { comments } : {}),
    },
  };
}
export const FEEDBACK_STATUSES = [
  "submitted",
  "reviewed",
  "approved",
  "rejected",
  "resolved",
] as const;

export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export function isValidFeedbackId(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export type UpdateFeedbackStatusResult =
  | {
      valid: true;
      status: FeedbackStatus;
    }
  | {
      valid: false;
      error: string;
    };

export function validateUpdateFeedbackStatus(
  body: unknown,
): UpdateFeedbackStatusResult {
  if (!isRecord(body) || !isOneOf(FEEDBACK_STATUSES, body.status)) {
    return {
      valid: false,
      error: `status must be one of: ${FEEDBACK_STATUSES.join(", ")}.`,
    };
  }

  return { valid: true, status: body.status };
}

export interface ListFeedbackFilters {
  limit: number;
  offset: number;
  type?: FeedbackType;
  status?: FeedbackStatus;
  category?: FeedbackCategory;
  search?: string;
}

export type ListFeedbackQueryResult =
  | {
      valid: true;
      data: ListFeedbackFilters;
    }
  | {
      valid: false;
      error: string;
    };

const DEFAULT_LIST_LIMIT = 25;
const MAX_LIST_LIMIT = 100;
const MAX_LIST_OFFSET = 1_000_000;

function readQueryValue(
  input: Record<string, unknown>,
  field: string,
): { value?: string } | { error: string } {
  const raw = input[field];

  if (raw === undefined || raw === "") {
    return {};
  }

  if (typeof raw !== "string") {
    return { error: `${field} must be a single value.` };
  }

  const value = raw.trim();

  return value ? { value } : {};
}

export function parseListFeedbackQuery(
  query: unknown,
): ListFeedbackQueryResult {
  const input = isRecord(query) ? query : {};

  const values: Record<string, string | undefined> = {};

  for (const field of [
    "limit",
    "offset",
    "type",
    "status",
    "category",
    "search",
  ]) {
    const result = readQueryValue(input, field);

    if ("error" in result) {
      return { valid: false, error: result.error };
    }

    values[field] = result.value;
  }

  const limit =
    values.limit === undefined ? DEFAULT_LIST_LIMIT : Number(values.limit);

  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIST_LIMIT) {
    return {
      valid: false,
      error: `limit must be an integer between 1 and ${MAX_LIST_LIMIT}.`,
    };
  }

  const offset = values.offset === undefined ? 0 : Number(values.offset);

  if (!Number.isInteger(offset) || offset < 0 || offset > MAX_LIST_OFFSET) {
    return {
      valid: false,
      error: "offset must be a non-negative integer.",
    };
  }

  if (values.type !== undefined && !isOneOf(FEEDBACK_TYPES, values.type)) {
    return { valid: false, error: "Unsupported feedback type." };
  }

  if (values.status !== undefined && !isOneOf(FEEDBACK_STATUSES, values.status)) {
    return { valid: false, error: "Unsupported feedback status." };
  }

  if (
    values.category !== undefined &&
    !isOneOf(FEEDBACK_CATEGORIES, values.category)
  ) {
    return { valid: false, error: "Unsupported feedback category." };
  }

  if (
    values.search !== undefined &&
    (values.search.length < 2 || values.search.length > 100)
  ) {
    return {
      valid: false,
      error: "search must be between 2 and 100 characters.",
    };
  }

  return {
    valid: true,
    data: {
      limit,
      offset,
      ...(values.type ? { type: values.type as FeedbackType } : {}),
      ...(values.status ? { status: values.status as FeedbackStatus } : {}),
      ...(values.category
        ? { category: values.category as FeedbackCategory }
        : {}),
      ...(values.search ? { search: values.search } : {}),
    },
  };
}






export function parseApprovedFeedbackQuery(
  query: unknown,
): ApprovedFeedbackQueryResult {
  const input = isRecord(query) ? query : {};
  const result = readQueryValue(input, "limit");

  if ("error" in result) {
    return { valid: false, error: result.error };
  }

  const limit =
    result.value === undefined ? DEFAULT_APPROVED_LIMIT : Number(result.value);

  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_APPROVED_LIMIT) {
    return {
      valid: false,
      error: `limit must be an integer between 1 and ${MAX_APPROVED_LIMIT}.`,
    };
  }

  return { valid: true, limit };
}