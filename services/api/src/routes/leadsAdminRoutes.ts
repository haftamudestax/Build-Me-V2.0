import { Router } from "express";

import { requireAuth } from "../middleware/requireAuth";
import { requireRole } from "../middleware/requireRole";
import { listLeads } from "../services/leadsAdmin.service";
import { parseLeadsQuery } from "../validators/leadsAdmin.validator";

const router = Router();

router.use(requireAuth, requireRole);

/** ?limit&offset&source&status&origin&search&days */
router.get("/", async (req, res) => {
  const query = parseLeadsQuery(req.query);

  if (!query.valid) {
    return res.status(400).json({ error: query.error });
  }

  try {
    return res.json({ data: await listLeads(query.data) });
  } catch {
    return res.status(500).json({ error: "The leads could not be loaded." });
  }
});

export default router;