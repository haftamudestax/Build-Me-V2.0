import { Router } from "express";

import { requireAuth } from "../middleware/requireAuth";
import { requireRole } from "../middleware/requireRole";
import { getDashboardOverview } from "../services/overview.service";

const router = Router();

router.use(requireAuth, requireRole);

const DEFAULT_DAYS = 30;
const MAX_DAYS = 365;

/** Everything the dashboard home page shows: ?days=30 */
router.get("/", async (req, res) => {
  const raw = req.query.days;

  if (raw !== undefined && typeof raw !== "string") {
    return res.status(400).json({ error: "days must be a single value." });
  }

  const days = raw === undefined || raw === "" ? DEFAULT_DAYS : Number(raw);

  if (!Number.isInteger(days) || days < 1 || days > MAX_DAYS) {
    return res.status(400).json({
      error: `days must be an integer between 1 and ${MAX_DAYS}.`,
    });
  }

  try {
    return res.json({ data: await getDashboardOverview(days) });
  } catch (error) {
    console.error("[Overview] Unexpected error.", {
      message: error instanceof Error ? error.message : typeof error,
    });

    return res
      .status(500)
      .json({ error: "The dashboard summary could not be loaded." });
  }
});

export default router;