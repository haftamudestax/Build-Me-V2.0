import { Router } from "express";
import bookingsRouter from './bookings.routes';
import referralsRouter from "./referrals";
import feedbackRouter, { feedbackAdminRouter }  from "./feedback.routes";
import overviewRouter from "./overviewRoutes";
// import {
//   bookingsAdminRouter,
//   leadsAdminRouter,
// } from "./adminRecordsRoutes";
import { bookingsAdminRouter } from "./adminRecordsRoutes";
import leadsAdminRouter from "./leadsAdminRoutes";

import eventsAdminRouter from "./eventsAdminRoutes";
import usersAdminRouter from "./usersAdminRoutes";

const router = Router();

router.use("/bookings", bookingsRouter);
router.use("/referrals", referralsRouter);
router.use("/feedback", feedbackRouter);
router.use("/admin/feedback", feedbackAdminRouter);
router.use("/admin/overview", overviewRouter);
router.use("/admin/bookings", bookingsAdminRouter);
router.use("/admin/leads", leadsAdminRouter);
router.use("/admin/events", eventsAdminRouter);
router.use("/admin/users", usersAdminRouter);

export default router;