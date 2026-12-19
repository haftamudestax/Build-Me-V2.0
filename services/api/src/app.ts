import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import cors from "cors";

import { isAllowedOrigin } from "./config/cors";
import { bookingsAdminRouter } from "./routes/adminRecordsRoutes";
import analyticsRoutes from "./routes/analyticsRoutes";
import eventsAdminRouter from "./routes/eventsAdminRoutes";
import leadsAdminRouter from "./routes/leadsAdminRoutes";
import overviewRouter from "./routes/overviewRoutes";
import bookingRoutes from "./routes/Routes";
import usersAdminRouter from "./routes/usersAdminRoutes";

const app = express();

app.disable("x-powered-by");

// First, so the browser's permission check (an OPTIONS request with no sign-in
// token) is answered before anything else can refuse it.
app.use(
  cors({
    origin: (origin, callback) => callback(null, isAllowedOrigin(origin)),
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Accept", "Idempotency-Key"],
    maxAge: 86_400,
  }),
);

app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => {
  res.send("Server is running");
});

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok" });
});

// Admin data is private. Browsers and CDNs must never keep a copy.
app.use("/api/admin", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// Admin routes. Each one checks sign-in and role itself.
app.use("/api/admin/analytics", analyticsRoutes);
app.use("/api/admin/overview", overviewRouter);
app.use("/api/admin/bookings", bookingsAdminRouter);
app.use("/api/admin/leads", leadsAdminRouter);
app.use("/api/admin/events", eventsAdminRouter);
app.use("/api/admin/users", usersAdminRouter);

// Everything else under /api, including feedback and Talk To Us.
app.use("/api", bookingRoutes);

// Placeholders from earlier. Safe to delete once nothing calls them.
app.get("/api/events", async (_req: Request, res: Response) => {
  res.json({ message: "Events API endpoint is working" });
});

app.get("/api/leads", async (_req: Request, res: Response) => {
  res.json({ message: "Leads API endpoint is working" });
});

// An unknown /api address gets JSON, never an HTML page.
app.use("/api", (_req: Request, res: Response) => {
  res.status(404).json({ error: "Not found" });
});

app.use(
  (err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (
      typeof err === "object" &&
      err !== null &&
      "type" in err &&
      err.type === "entity.too.large"
    ) {
      return res.status(413).json({
        error: "Payload too large",
      });
    }

    if (err instanceof SyntaxError && "body" in err) {
      return res.status(400).json({
        error: "Invalid JSON",
      });
    }

    next(err);
  },
);

// Last: anything unexpected becomes a JSON error with nothing sensitive in it.
app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  // Too late to send a new reply, so let Express close the connection.
  if (res.headersSent) {
    next(err);
    return;
  }

  console.error("[API] Unhandled error.", {
    message: err instanceof Error ? err.message : typeof err,
  });

  res.status(500).json({ error: "Internal server error" });
});

export default app;