import { Router } from "express";
import bookingsRouter from './bookings.routes';
import referralsRouter from "./referrals";
import feedbackRouter, { feedbackAdminRouter }  from "./feedback.routes";

const router = Router();

router.use("/bookings", bookingsRouter);
router.use("/referrals", referralsRouter);
router.use("/feedback", feedbackRouter);
router.use("/admin/feedback", feedbackAdminRouter);

export default router;