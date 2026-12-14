import { Router } from "express";

import { requireAuth } from "../middleware/requireAuth";
import { requireRole } from "../middleware/requireRole";
import type { AdminTable } from "../services/adminRecords.query";
import { listAdminRecords } from "../services/adminRecords.service";
import { parseAdminRecordsQuery } from "../validators/adminRecords.validator";

function createAdminRecordsRouter(table: AdminTable): Router {
  const router = Router();

  router.use(requireAuth, requireRole);

  /** ?limit&offset&search&status&type */
  router.get("/", async (req, res) => {
    const query = parseAdminRecordsQuery(req.query);

    if (!query.valid) {
      return res.status(400).json({ error: query.error });
    }

    try {
      return res.json({ data: await listAdminRecords(table, query.data) });
    } catch (error) {
      if (error instanceof Error && error.message === "ADMIN_TABLE_NOT_FOUND") {
        return res
          .status(404)
          .json({ error: `The ${table} table could not be found.` });
      }

      return res.status(500).json({ error: "The records could not be loaded." });
    }
  });

  return router;
}

export const bookingsAdminRouter = createAdminRecordsRouter("bookings");
export const leadsAdminRouter = createAdminRecordsRouter("leads");