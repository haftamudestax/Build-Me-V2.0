import {
  Router,
  type NextFunction,
  type Response,
} from "express";

import {
  requireAuth,
  type AuthenticatedRequest,
} from "../middleware/requireAuth";
import {
  AssistantServiceError,
  getAssistantSession,
  sendAssistantMessage,
} from "../services/assistant.service";
import {
  validateAssistantMessage,
  validateConversationIdParam,
} from "../validators/assistant.validator";

const router = Router();

function handleAssistantError(
  error: unknown,
  res: Response,
  next: NextFunction,
) {
  if (!(error instanceof AssistantServiceError)) {
    return next(error);
  }

  if (error.retryAfterSec !== undefined) {
    res.setHeader("Retry-After", String(error.retryAfterSec));
  }

  return res.status(error.status).json({
    error: error.publicMessage,
  });
}

/**
 * Send a message to the ownership assistant.
 *
 * Body: { message: string, conversationId?: string }
 * Requires a valid Supabase access token. The user ID is taken from that
 * token and passed to ai-assistant, so the caller cannot choose whose
 * ownership data is used.
 */
router.post(
  "/message",
  requireAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const user = req.authenticatedUser;

      if (!user) {
        return res.status(401).json({
          error: "Authentication required.",
        });
      }

      const validation = validateAssistantMessage(req.body);

      if (!validation.valid) {
        return res.status(400).json({
          error: validation.error,
        });
      }

      const reply = await sendAssistantMessage(user.id, validation.data);

      return res.status(200).json({
        data: reply,
      });
    } catch (error) {
      return handleAssistantError(error, res, next);
    }
  },
);

/**
 * Fetch one of the caller's own conversations.
 * Another user's conversation ID returns 404.
 */
router.get(
  "/session/:conversationId",
  requireAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const user = req.authenticatedUser;

      if (!user) {
        return res.status(401).json({
          error: "Authentication required.",
        });
      }

      const validation = validateConversationIdParam(req.params.conversationId);

      if (!validation.valid) {
        return res.status(400).json({
          error: validation.error,
        });
      }

      const session = await getAssistantSession(user.id, validation.data);

      return res.status(200).json({
        data: session,
      });
    } catch (error) {
      return handleAssistantError(error, res, next);
    }
  },
);

export default router;
