import { Router } from "express";

import { requireAuth } from "../middleware/requireAuth";
import { requireRole } from "../middleware/requireRole";
import {
  getEventsSummary,
  listFeatureEvents,
} from "../services/eventsAdmin.service";
import {
  isValidFeature,
  parseEventsListQuery,
  parseEventsSummaryQuery,
} from "../validators/eventsAdmin.validator";

const router = Router();

router.use(requireAuth, requireRole);

const FAILED = "The events could not be loaded.";

/** One card for each feature: ?days=30 */
router.get("/", async (req, res) => {
  const query = parseEventsSummaryQuery(req.query);

  if (!query.valid) {
    return res.status(400).json({ error: query.error });
  }

  try {
    return res.json({ data: await getEventsSummary(query.days) });
  } catch {
    return res.status(500).json({ error: FAILED });
  }
});

/** The events of one feature: ?limit&offset&eventName&eventType&days */
router.get("/:feature", async (req, res) => {
  if (!isValidFeature(req.params.feature)) {
    return res.status(400).json({ error: "feature is not valid." });
  }

  const query = parseEventsListQuery(req.query);

  if (!query.valid) {
    return res.status(400).json({ error: query.error });
  }

  try {
    return res.json({
      data: await listFeatureEvents(req.params.feature, query.data),
    });
  } catch {
    return res.status(500).json({ error: FAILED });
  }
});

export default router;