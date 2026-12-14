import { Router, type Request } from "express";

import { requireAuth } from "../middleware/requireAuth";
import { requireRole } from "../middleware/requireRole";
import {
  UserDeleteBlockedError,
  deleteAdminUser,
  listAdminUsers,
  resolveActorId,
} from "../services/usersAdmin.service";
import {
  isValidUserId,
  parseUsersListQuery,
} from "../validators/usersAdmin.validator";

const router = Router();

router.use(requireAuth, requireRole);

function bearerToken(req: Request): string | null {
  const match = /^Bearer\s+(.+)$/i.exec(req.get("authorization") ?? "");

  return match ? match[1] : null;
}

function statusFor(error: unknown): { status: number; message: string } {
  const code = error instanceof Error ? error.message : "";

  switch (code) {
    case "USERS_NOT_CONFIGURED":
      return {
        status: 503,
        message:
          "User management is not set up. The API needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
      };
    case "USERS_UNAUTHENTICATED":
      return { status: 401, message: "Please sign in again." };
    case "USER_NOT_FOUND":
      return {
        status: 404,
        message: "That user could not be found. They may already be deleted.",
      };
    default:
      return { status: 500, message: "The request could not be completed." };
  }
}

/** ?limit&offset&search&role */
router.get("/", async (req, res) => {
  const query = parseUsersListQuery(req.query);

  if (!query.valid) {
    return res.status(400).json({ error: query.error });
  }

  const token = bearerToken(req);

  if (!token) {
    return res.status(401).json({ error: "Please sign in again." });
  }

  try {
    const actorId = await resolveActorId(token);

    return res.json({ data: await listAdminUsers(actorId, query.data) });
  } catch (error) {
    const { status, message } = statusFor(error);

    return res.status(status).json({ error: message });
  }
});

router.delete("/:id", async (req, res) => {
  if (!isValidUserId(req.params.id)) {
    return res.status(400).json({ error: "id must be a valid UUID." });
  }

  const token = bearerToken(req);

  if (!token) {
    return res.status(401).json({ error: "Please sign in again." });
  }

  try {
    const actorId = await resolveActorId(token);

    await deleteAdminUser(actorId, req.params.id);

    return res.json({ data: { id: req.params.id } });
  } catch (error) {
    if (error instanceof UserDeleteBlockedError) {
      return res.status(403).json({ error: error.reason });
    }

    const { status, message } = statusFor(error);

    return res.status(status).json({ error: message });
  }
});

export default router;