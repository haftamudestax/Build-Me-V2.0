import type { PoolClient } from "pg";

import { pool } from "./bookings.service";
import type {
  CreateFeedbackInput,
  FeedbackStatus,
  ListFeedbackFilters,
} from "../validators/feedback.validator";
import { toDisplayName } from "./feedback-display";

export interface CreatedFeedback {
  id: string;
  type: string;
  status: string;
  createdAt: Date;
}

/** One feedback record, as the admin dashboard sees it. */
export interface AdminFeedback {
  id: string;
  visitorId: string;
  type: string;
  status: string;
  name: string | null;
  email: string | null;
  category: string | null;
  rating: number | null;
  npsScore: number | null;
  comments: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface FeedbackListResult {
  items: AdminFeedback[];
  total: number;
  limit: number;
  offset: number;
}

interface FeedbackRow {
  id: string;
  type: string;
  status: string;
  created_at: Date;
}

interface AdminFeedbackRow {
  id: string;
  visitor_id: string;
  type: string;
  status: string;
  name: string | null;
  email: string | null;
  category: string | null;
  rating: number | null;
  nps_score: number | null;
  comments: string | null;
  created_at: Date;
  updated_at: Date;
}

interface FeedbackDetailsRow {
  type: string;
  name: string | null;
  email: string | null;
  category: string | null;
  rating: number | null;
  nps_score: number | null;
  comments: string | null;
}

interface PostgreSQLError extends Error {
  code?: string;
  severity?: string;
  schema?: string;
  table?: string;
  column?: string;
  constraint?: string;
}

const FEEDBACK_COLUMNS = `
  id,
  type,
  status,
  created_at
`;

const FEEDBACK_DETAILS_COLUMNS = `
  type,
  name,
  email,
  category,
  rating,
  nps_score,
  comments
`;

const ADMIN_FEEDBACK_COLUMNS = `
  id,
  visitor_id,
  type,
  status,
  name,
  email,
  category,
  rating,
  nps_score,
  comments,
  created_at,
  updated_at
`;

const KNOWN_FEEDBACK_ERRORS = new Set([
  "VISITOR_NOT_FOUND",
  "IDEMPOTENCY_KEY_REUSED",
  "FEEDBACK_LOOKUP_FAILED",
  "FEEDBACK_CREATION_FAILED",
  "FEEDBACK_NOT_FOUND",
  "FEEDBACK_LIST_FAILED",
  "FEEDBACK_UPDATE_FAILED",
  "FEEDBACK_DELETE_FAILED",
]);

function toCreatedFeedback(row: FeedbackRow): CreatedFeedback {
  return {
    id: row.id,
    type: row.type,
    status: row.status,
    createdAt: row.created_at,
  };
}

function toAdminFeedback(row: AdminFeedbackRow): AdminFeedback {
  return {
    id: row.id,
    visitorId: row.visitor_id,
    type: row.type,
    status: row.status,
    name: row.name,
    email: row.email,
    category: row.category,
    rating: row.rating,
    npsScore: row.nps_score,
    comments: row.comments,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Logs database error metadata without logging submitted
 * feedback values or PostgreSQL error details.
 */
function logFeedbackDatabaseError(error: unknown): void {
  if (!(error instanceof Error)) {
    console.error("[Feedback] Database operation failed.", {
      errorType: typeof error,
    });
    return;
  }

  const databaseError = error as PostgreSQLError;

  console.error("[Feedback] Database operation failed.", {
    message: databaseError.message,
    code: databaseError.code,
    severity: databaseError.severity,
    schema: databaseError.schema,
    table: databaseError.table,
    column: databaseError.column,
    constraint: databaseError.constraint,
  });
}

/** Escapes % and _ so a search term is matched literally by ILIKE. */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (character) => `\\${character}`);
}

async function getFeedbackDetails(
  client: PoolClient,
  feedbackId: string,
): Promise<FeedbackDetailsRow> {
  const result = await client.query<FeedbackDetailsRow>(
    `SELECT ${FEEDBACK_DETAILS_COLUMNS}
     FROM feedback
     WHERE id = $1
     LIMIT 1`,
    [feedbackId],
  );

  const feedback = result.rows[0];

  if (!feedback) {
    throw new Error("FEEDBACK_LOOKUP_FAILED");
  }

  return feedback;
}

function isSameFeedbackRequest(
  saved: FeedbackDetailsRow,
  input: CreateFeedbackInput,
): boolean {
  return (
    saved.type === input.type &&
    saved.name === (input.name ?? null) &&
    saved.email === (input.email ?? null) &&
    saved.category === (input.category ?? null) &&
    saved.rating === (input.rating ?? null) &&
    saved.nps_score === (input.npsScore ?? null) &&
    saved.comments === (input.comments ?? null)
  );
}

async function getExistingIdempotentFeedback(
  client: PoolClient,
  visitorId: string,
  idempotencyKey: string,
): Promise<FeedbackRow | null> {
  const result = await client.query<FeedbackRow>(
    `SELECT ${FEEDBACK_COLUMNS}
     FROM feedback
     WHERE visitor_id = $1
       AND idempotency_key = $2
     LIMIT 1
     FOR UPDATE`,
    [visitorId, idempotencyKey],
  );

  return result.rows[0] ?? null;
}

async function verifyIdempotentFeedback(
  client: PoolClient,
  feedback: FeedbackRow,
  input: CreateFeedbackInput,
): Promise<void> {
  const saved = await getFeedbackDetails(client, feedback.id);

  if (!isSameFeedbackRequest(saved, input)) {
    throw new Error("IDEMPOTENCY_KEY_REUSED");
  }
}

export async function createFeedback(
  input: CreateFeedbackInput,
): Promise<CreatedFeedback> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Step 1: Verify that the visitor exists.
    const visitor = await client.query(
      `SELECT id
       FROM visitors
       WHERE id = $1
       LIMIT 1`,
      [input.visitorId],
    );

    if (visitor.rowCount === 0) {
      throw new Error("VISITOR_NOT_FOUND");
    }

    // Step 2: Check for an existing idempotent submission.
    if (input.idempotencyKey) {
      const existingFeedback =
        await getExistingIdempotentFeedback(
          client,
          input.visitorId,
          input.idempotencyKey,
        );

      if (existingFeedback) {
        await verifyIdempotentFeedback(
          client,
          existingFeedback,
          input,
        );

        await client.query("COMMIT");

        return toCreatedFeedback(existingFeedback);
      }
    }

    // Step 3: Insert the feedback.
    const result = await client.query<FeedbackRow>(
      `INSERT INTO feedback (
        visitor_id,
        type,
        name,
        email,
        category,
        rating,
        nps_score,
        comments,
        status,
        idempotency_key
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      ON CONFLICT (visitor_id, idempotency_key)
      DO NOTHING
      RETURNING ${FEEDBACK_COLUMNS}`,
      [
        input.visitorId,
        input.type,
        input.name ?? null,
        input.email ?? null,
        input.category ?? null,
        input.rating ?? null,
        input.npsScore ?? null,
        input.comments ?? null,
        "submitted",
        input.idempotencyKey ?? null,
      ],
    );

    const feedback = result.rows[0];

    // Step 4: Handle a concurrent request using the same key.
    if (!feedback && input.idempotencyKey) {
      const existingFeedback =
        await getExistingIdempotentFeedback(
          client,
          input.visitorId,
          input.idempotencyKey,
        );

      if (!existingFeedback) {
        throw new Error("FEEDBACK_CREATION_FAILED");
      }

      await verifyIdempotentFeedback(
        client,
        existingFeedback,
        input,
      );

      await client.query("COMMIT");

      return toCreatedFeedback(existingFeedback);
    }

    if (!feedback) {
      throw new Error("FEEDBACK_CREATION_FAILED");
    }

    // Step 5: Commit the successful submission.
    await client.query("COMMIT");

    return toCreatedFeedback(feedback);
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // Preserve the original error if rollback also fails.
    }

    if (
      error instanceof Error &&
      KNOWN_FEEDBACK_ERRORS.has(error.message)
    ) {
      throw error;
    }

    logFeedbackDatabaseError(error);

    // Keep internal database details out of the API response, preserving the caught error as cause.
    throw new Error("FEEDBACK_CREATION_FAILED", { cause: error });
  } finally {
    client.release();
  }
}

/**
 * Runs an admin database operation. Known errors pass through; anything else
 * is logged without its values and replaced with a safe error.
 */
async function runAdminOperation<T>(
  failureCode: string,
  operation: () => Promise<T>,
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof Error && KNOWN_FEEDBACK_ERRORS.has(error.message)) {
      throw error;
    }

    logFeedbackDatabaseError(error);

    throw new Error(failureCode, { cause: error });
  }
}

/** Lists feedback, newest first, with optional filters and paging. */
export async function listFeedback(
  filters: ListFeedbackFilters,
): Promise<FeedbackListResult> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.type) {
    params.push(filters.type);
    conditions.push(`type = $${params.length}`);
  }

  if (filters.status) {
    params.push(filters.status);
    conditions.push(`status = $${params.length}`);
  }

  if (filters.category) {
    params.push(filters.category);
    conditions.push(`category = $${params.length}`);
  }

  if (filters.search) {
    params.push(`%${escapeLike(filters.search)}%`);
    const term = `$${params.length}`;

    conditions.push(
      `(name ILIKE ${term} OR email ILIKE ${term} OR comments ILIKE ${term})`,
    );
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  return runAdminOperation("FEEDBACK_LIST_FAILED", async () => {
    const [totalResult, rowsResult] = await Promise.all([
      pool.query<{ total: number }>(
        `SELECT COUNT(*)::int AS total FROM feedback ${where}`,
        params,
      ),
      pool.query<AdminFeedbackRow>(
        `SELECT ${ADMIN_FEEDBACK_COLUMNS}
         FROM feedback
         ${where}
         ORDER BY created_at DESC, id
         LIMIT $${params.length + 1}
         OFFSET $${params.length + 2}`,
        [...params, filters.limit, filters.offset],
      ),
    ]);

    return {
      items: rowsResult.rows.map(toAdminFeedback),
      total: totalResult.rows[0]?.total ?? 0,
      limit: filters.limit,
      offset: filters.offset,
    };
  });
}

export async function getFeedbackById(id: string): Promise<AdminFeedback> {
  return runAdminOperation("FEEDBACK_LOOKUP_FAILED", async () => {
    const result = await pool.query<AdminFeedbackRow>(
      `SELECT ${ADMIN_FEEDBACK_COLUMNS}
       FROM feedback
       WHERE id = $1
       LIMIT 1`,
      [id],
    );

    const row = result.rows[0];

    if (!row) {
      throw new Error("FEEDBACK_NOT_FOUND");
    }

    return toAdminFeedback(row);
  });
}

/** Approve, reject, review, resolve or reopen a piece of feedback. */
export async function updateFeedbackStatus(
  id: string,
  status: FeedbackStatus,
): Promise<AdminFeedback> {
  return runAdminOperation("FEEDBACK_UPDATE_FAILED", async () => {
    const result = await pool.query<AdminFeedbackRow>(
      `UPDATE feedback
       SET status = $2,
           updated_at = NOW()
       WHERE id = $1
       RETURNING ${ADMIN_FEEDBACK_COLUMNS}`,
      [id, status],
    );

    const row = result.rows[0];

    if (!row) {
      throw new Error("FEEDBACK_NOT_FOUND");
    }

    return toAdminFeedback(row);
  });
}

/** Permanently deletes a piece of feedback. */
export async function deleteFeedback(id: string): Promise<void> {
  await runAdminOperation("FEEDBACK_DELETE_FAILED", async () => {
    const result = await pool.query(
      `DELETE FROM feedback
       WHERE id = $1`,
      [id],
    );

    if (result.rowCount === 0) {
      throw new Error("FEEDBACK_NOT_FOUND");
    }
  });
}



/** What the public website may show. Never includes an email address. */
export interface PublicFeedback {
  id: string;
  type: "rating" | "nps";
  category: string | null;
  /** Stars (1 to 5). Only rating feedback has one. */
  rating: number | null;
  quote: string;
  displayName: string;
  createdAt: Date;
}

interface PublicFeedbackRow {
  id: string;
  type: string;
  category: string | null;
  rating: number | null;
  comments: string;
  name: string | null;
  created_at: Date;
}

/** Approved feedback with a comment, newest first, for the public site. */
export async function listApprovedFeedback(
  limit: number,
): Promise<PublicFeedback[]> {
  return runAdminOperation("FEEDBACK_LIST_FAILED", async () => {
    const result = await pool.query<PublicFeedbackRow>(
      `SELECT id, type, category, rating, comments, name, created_at
       FROM feedback
       WHERE status = 'approved'
         AND type IN ('rating', 'nps')
         AND comments IS NOT NULL
         AND BTRIM(comments) <> ''
       ORDER BY created_at DESC, id
       LIMIT $1`,
      [limit],
    );

    return result.rows.map((row) => ({
      id: row.id,
      type: row.type === "nps" ? "nps" : "rating",
      category: row.category,
      rating: row.type === "rating" ? row.rating : null,
      quote: row.comments.trim(),
      displayName: toDisplayName(row.name),
      createdAt: row.created_at,
    }));
  });
}