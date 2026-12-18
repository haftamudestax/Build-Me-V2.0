import { Router, type Request, type Response } from "express";

import { requireAuth } from "../middleware/requireAuth";
import { requireRole } from "../middleware/requireRole";

const router = Router();

router.use(requireAuth, requireRole);

const allowedEndpoints = {
  navbarKpis: "/api/reports/navbar/kpis",
  navbarEvents: "/api/events",
  heroSummary: "/api/analytics/hero/summary",
  heroEvents: "/api/analytics/hero/events",
  deliveryProjectSummary: "/api/analytics/delivery-project/summary",
  deliveryProjectEvents: "/api/analytics/delivery-project/events",
  mentorMeSummary: "/api/analytics/mentor-me/summary",
  mentorMeEvents: "/api/analytics/mentor-me/events",
  coffeeWithMeSummary: "/api/analytics/coffee-with-me/summary",
  coffeeWithMeEvents: "/api/analytics/coffee-with-me/events",
  ownershipAuditSummary: "/api/analytics/ownership-audit/summary",
  ownershipAuditEvents: "/api/analytics/ownership-audit/events",
  feedbackSummary: "/api/analytics/feedback/summary",
  feedbackBreakdown: "/api/analytics/feedback/breakdown",
  feedbackEngagementSummary: "/api/analytics/feedback/engagement/summary",
  feedbackEngagementBreakdown: "/api/analytics/feedback/engagement/breakdown",
  feedbackEvents: "/api/analytics/feedback/events",
  talkToUsSummary: "/api/analytics/talk-to-us/summary",
  talkToUsBreakdown: "/api/analytics/talk-to-us/breakdown",
  talkToUsEvents: "/api/analytics/talk-to-us/events",
  cookieConsentSummary: "/api/analytics/cookie-consent/summary",
  cookieConsentBreakdown: "/api/analytics/cookie-consent/breakdown",
  cookieConsentEvents: "/api/analytics/cookie-consent/events",
  productSummary: "/api/analytics/product/summary",
  productDetail: "/api/analytics/product/detail",
} as const;

type EndpointKey = keyof typeof allowedEndpoints;

const allowedQueryParams: Record<EndpointKey, string[]> = {
  navbarKpis: ["days"],
  navbarEvents: ["limit", "offset"],
  heroSummary: [],
  heroEvents: ["limit", "offset"],
  deliveryProjectSummary: ["days"],
  deliveryProjectEvents: ["limit", "offset", "event_name"],
  mentorMeSummary: ["days"],
  mentorMeEvents: ["limit", "offset", "event_name"],
  coffeeWithMeSummary: ["days"],
  coffeeWithMeEvents: ["limit", "offset", "event_name"],
  ownershipAuditSummary: ["days"],
  ownershipAuditEvents: ["limit", "offset", "event_name"],
  feedbackSummary: ["days"],
  feedbackBreakdown: ["days"],
  feedbackEngagementSummary: ["days"],
  feedbackEngagementBreakdown: ["days"],
  feedbackEvents: ["limit", "offset", "event_name"],
  talkToUsSummary: ["days"],
  talkToUsBreakdown: ["days"],
  talkToUsEvents: ["limit", "offset", "event_name"],
  cookieConsentSummary: ["days"],
  cookieConsentBreakdown: ["days"],
  cookieConsentEvents: ["limit", "offset", "event_name"],
  productSummary: ["days"],
  productDetail: ["days", "product"],
};

async function proxyAnalytics(
  req: Request,
  res: Response,
  endpoint: EndpointKey,
): Promise<void> {
  const baseUrl = process.env.ANALYTICS_API_URL;
  const adminToken = process.env.ADMIN_API_TOKEN;

  if (!baseUrl || !adminToken) {
    res.status(500).json({
      error: "Analytics service configuration is missing.",
    });
    return;
  }

  let target: URL;

  try {
    target = new URL(allowedEndpoints[endpoint], baseUrl);
  } catch {
    res.status(500).json({
      error: "Analytics service URL is invalid.",
    });
    return;
  }

  for (const key of allowedQueryParams[endpoint]) {
    const value = req.query[key];

    // Accept only a single string value, never arrays or objects.
    if (typeof value === "string") {
      target.searchParams.set(key, value);
    }
  }

  try {
    const upstream = await fetch(target, {
      method: "GET",
      headers: {
        "X-Admin-Token": adminToken,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(15_000),
    });

    const body = await upstream.text();

    res
      .status(upstream.status)
      .type(upstream.headers.get("content-type") ?? "application/json")
      .send(body);
  } catch {
    res.status(502).json({
      error: "Analytics service is unavailable.",
    });
  }
}

router.get("/navbar/kpis", (req, res) =>
  proxyAnalytics(req, res, "navbarKpis"),
);

router.get("/navbar/events", (req, res) =>
  proxyAnalytics(req, res, "navbarEvents"),
);

router.get("/hero/summary", (req, res) =>
  proxyAnalytics(req, res, "heroSummary"),
);

router.get("/hero/events", (req, res) =>
  proxyAnalytics(req, res, "heroEvents"),
);

router.get("/delivery-project/summary", (req, res) =>
  proxyAnalytics(req, res, "deliveryProjectSummary"),
);

router.get("/delivery-project/events", (req, res) =>
  proxyAnalytics(req, res, "deliveryProjectEvents"),
);

router.get("/mentor-me/summary", (req, res) =>
  proxyAnalytics(req, res, "mentorMeSummary"),
);

router.get("/mentor-me/events", (req, res) =>
  proxyAnalytics(req, res, "mentorMeEvents"),
);

router.get("/coffee-with-me/summary", (req, res) =>
  proxyAnalytics(req, res, "coffeeWithMeSummary"),
);

router.get("/coffee-with-me/events", (req, res) =>
  proxyAnalytics(req, res, "coffeeWithMeEvents"),
);

router.get("/ownership-audit/summary", (req, res) =>
  proxyAnalytics(req, res, "ownershipAuditSummary"),
);

router.get("/ownership-audit/events", (req, res) =>
  proxyAnalytics(req, res, "ownershipAuditEvents"),
);

router.get("/feedback/summary", (req, res) =>
  proxyAnalytics(req, res, "feedbackSummary"),
);
router.get("/feedback/breakdown", (req, res) =>
  proxyAnalytics(req, res, "feedbackBreakdown"),
);

router.get("/feedback/engagement/summary", (req, res) =>
  proxyAnalytics(req, res, "feedbackEngagementSummary"),
);

router.get("/feedback/engagement/breakdown", (req, res) =>
  proxyAnalytics(req, res, "feedbackEngagementBreakdown"),
);

router.get("/feedback/events", (req, res) =>
  proxyAnalytics(req, res, "feedbackEvents"),
);

router.get("/talk-to-us/summary", (req, res) =>
  proxyAnalytics(req, res, "talkToUsSummary"),
);

router.get("/talk-to-us/breakdown", (req, res) =>
  proxyAnalytics(req, res, "talkToUsBreakdown"),
);

router.get("/talk-to-us/events", (req, res) =>
  proxyAnalytics(req, res, "talkToUsEvents"),
);

router.get("/cookie-consent/summary", (req, res) =>
  proxyAnalytics(req, res, "cookieConsentSummary"),
);

router.get("/cookie-consent/breakdown", (req, res) =>
  proxyAnalytics(req, res, "cookieConsentBreakdown"),
);

router.get("/cookie-consent/events", (req, res) =>
  proxyAnalytics(req, res, "cookieConsentEvents"),
);
router.get("/products/summary", (req, res) =>
  proxyAnalytics(req, res, "productSummary"),
);

router.get("/products/detail", (req, res) =>
  proxyAnalytics(req, res, "productDetail"),
);

export default router;