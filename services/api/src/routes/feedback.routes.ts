import {
  Router,
  type NextFunction,
  type Response,
} from "express";

import { requireAuth } from "../middleware/requireAuth";
import { requireRole } from "../middleware/requireRole";
import {
  createFeedback,
  deleteFeedback,
  getFeedbackById,
  listApprovedFeedback,
  listFeedback,
  updateFeedbackStatus,
} from "../services/feedback.service";
import {
  isValidFeedbackId,
  parseApprovedFeedbackQuery,
  parseListFeedbackQuery,
  validateCreateFeedback,
  validateUpdateFeedbackStatus,
} from "../validators/feedback.validator";

const router = Router();

/** Staff-only feedback management. Mount at /api/admin/feedback. */
export const feedbackAdminRouter = Router();

/**
 * Maps known feedback service errors to HTTP responses.
 */
function handleFeedbackError(
  error: unknown,
  res: Response,
  next: NextFunction,
) {
  if (!(error instanceof Error)) {
    return next(error);
  }

  switch (error.message) {
    case "VISITOR_NOT_FOUND":
      return res.status(400).json({
        error:
          "The visitor does not exist. Initialize visitor tracking first.",
      });

    case "IDEMPOTENCY_KEY_REUSED":
      return res.status(409).json({
        error:
          "This idempotency key was already used for a different feedback submission.",
      });

    case "FEEDBACK_NOT_FOUND":
      return res.status(404).json({
        error: "That feedback could not be found. It may have been deleted.",
      });

    case "FEEDBACK_LOOKUP_FAILED":
    case "FEEDBACK_CREATION_FAILED":
      return res.status(500).json({
        error: "The feedback submission could not be completed.",
      });

    case "FEEDBACK_LIST_FAILED":
    case "FEEDBACK_UPDATE_FAILED":
    case "FEEDBACK_DELETE_FAILED":
      return res.status(500).json({
        error: "The feedback request could not be completed.",
      });

    default:
      return next(error);
  }
}

/**
 * Submit visitor feedback.
 *
 * Supported feedback types:
 * - nps
 * - rating
 * - issue
 * - suggestion
 * - complaint
 */
router.post("/", async (req, res, next) => {
  const body =
    req.body &&
    typeof req.body === "object" &&
    !Array.isArray(req.body)
      ? {
          ...req.body,
          idempotencyKey:
            req.body.idempotencyKey ??
            req.get("Idempotency-Key") ??
            undefined,
        }
      : req.body;

  const validation = validateCreateFeedback(body);

  if (!validation.valid) {
    return res.status(400).json({
      error: validation.error,
    });
  }

  try {
    const feedback = await createFeedback(validation.data);

    return res.status(201).json({
      data: {
        id: feedback.id,
        reference: feedback.id,
        type: feedback.type,
        status: feedback.status,
        createdAt: feedback.createdAt,
      },
    });
  } catch (error) {
    return handleFeedbackError(error, res, next);
  }
});

/**
 * Public: approved feedback for the Testimonials section. No sign-in needed,
 * and it never returns email addresses.
 */
router.get("/approved", async (req, res, next) => {
  const query = parseApprovedFeedbackQuery(req.query);

  if (!query.valid) {
    return res.status(400).json({ error: query.error });
  }

  try {
    const items = await listApprovedFeedback(query.limit);

    // A new approval shows up within a minute.
    res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");

    return res.json({ data: { items } });
  } catch (error) {
    return handleFeedbackError(error, res, next);
  }
});

feedbackAdminRouter.use(requireAuth, requireRole);

/** List feedback: ?limit&offset&type&status&category&search */
feedbackAdminRouter.get("/", async (req, res, next) => {
  const query = parseListFeedbackQuery(req.query);

  if (!query.valid) {
    return res.status(400).json({ error: query.error });
  }

  try {
    return res.json({ data: await listFeedback(query.data) });
  } catch (error) {
    return handleFeedbackError(error, res, next);
  }
});

feedbackAdminRouter.get("/:id", async (req, res, next) => {
  if (!isValidFeedbackId(req.params.id)) {
    return res.status(400).json({ error: "id must be a valid UUID." });
  }

  try {
    return res.json({ data: await getFeedbackById(req.params.id) });
  } catch (error) {
    return handleFeedbackError(error, res, next);
  }
});

/** Body: { "status": "approved" | "rejected" | "reviewed" | "resolved" | "submitted" } */
feedbackAdminRouter.patch("/:id/status", async (req, res, next) => {
  if (!isValidFeedbackId(req.params.id)) {
    return res.status(400).json({ error: "id must be a valid UUID." });
  }

  const validation = validateUpdateFeedbackStatus(req.body);

  if (!validation.valid) {
    return res.status(400).json({ error: validation.error });
  }

  try {
    const updated = await updateFeedbackStatus(
      req.params.id,
      validation.status,
    );

    return res.json({ data: updated });
  } catch (error) {
    return handleFeedbackError(error, res, next);
  }
});

feedbackAdminRouter.delete("/:id", async (req, res, next) => {
  if (!isValidFeedbackId(req.params.id)) {
    return res.status(400).json({ error: "id must be a valid UUID." });
  }

  try {
    await deleteFeedback(req.params.id);

    return res.json({ data: { id: req.params.id } });
  } catch (error) {
    return handleFeedbackError(error, res, next);
  }
});

export default router;