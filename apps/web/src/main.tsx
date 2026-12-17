import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { configureNavAnalytics } from "@build-me/ui/navbar";
import {
  configureAnalytics,
  getAnalyticsConfig,
  trackAnalyticsEvent,
} from "@build-me/utils";
import type { AnalyticsEventName, AnalyticsEventType } from "@build-me/types";

import { installAnalyticsConsentGuard } from "./components/CookieConsent/analyticsGuard";
import {
  CONSENT_CHANGED_EVENT,
  CONSENT_EVENT_PREFIX,
} from "./components/CookieConsent/consentConfig";
import { getAnalyticsDecision } from "./components/CookieConsent/consentStore";
import { router } from "./routes/Routes.tsx";
import "./index.css";

const analyticsBaseUrl = import.meta.env.VITE_ANALYTICS_URL ?? "";

const normalizedAnalyticsBaseUrl = analyticsBaseUrl.trim()
  ? analyticsBaseUrl.trim().replace(/\/+$/, "")
  : "";

console.info("[Analytics] Startup configuration", {
  configured: Boolean(normalizedAnalyticsBaseUrl),
  baseUrl: normalizedAnalyticsBaseUrl || null,
});

const eventTypeByName: Record<string, AnalyticsEventType> = {
  // Work With Me
  "work_with_me.cta_clicked": "click",
  "work_with_me.opened": "click",
  "work_with_me.closed": "click",
  "work_with_me.reference_copied": "click",

  // Delivery Project
  "delivery_project.selected": "click",
  "delivery_project.started": "feature_use",
  "delivery_project.validation_failed": "feature_use",
  "delivery_project.booking_submitted": "feature_use",
  "delivery_project.confirmation_viewed": "view",
  "delivery_project.submission_failed": "feature_use",
  "delivery_project.back_to_paths": "click",

  // Mentor Me
  "mentor_me.selected": "click",
  "mentor_me.started": "feature_use",
  "mentor_me.validation_failed": "feature_use",
  "mentor_me.booking_submitted": "feature_use",
  "mentor_me.confirmation_viewed": "view",
  "mentor_me.submission_failed": "feature_use",
  "mentor_me.back_to_paths": "click",

  // Coffee With Me
  "coffee_with_me.selected": "click",
  "coffee_with_me.started": "feature_use",
  "coffee_with_me.validation_failed": "feature_use",
  "coffee_with_me.booking_submitted": "feature_use",
  "coffee_with_me.confirmation_viewed": "view",
  "coffee_with_me.submission_failed": "feature_use",
  "coffee_with_me.back_to_paths": "click",

  // Ownership Audit
  // These types must match EXPECTED_EVENT_TYPES in:
  // services/analytics/src/processing/ownership_audit.py
  "ownership_audit.selected": "click",
  "ownership_audit.started": "feature_use",
  "ownership_audit.answer_selected": "click",
  "ownership_audit.step_completed": "feature_use",
  "ownership_audit.validation_failed": "feature_use",
  "ownership_audit.registration_completed": "feature_use",
  "ownership_audit.completed": "feature_use",
  "ownership_audit.results_viewed": "view",
  "ownership_audit.next_steps_viewed": "view",
  "ownership_audit.path_selected": "click",
  "ownership_audit.restarted": "click",
  "ownership_audit.back_to_paths": "click",

  // Get Quick Wins
  "get_quick_wins.opened": "click",
  "get_quick_wins.closed": "click",
  //toolkit
  "ownership_toolkit.selected": "click",
  "ownership_toolkit.started": "feature_use",
  "ownership_toolkit.step_completed": "feature_use",
  "ownership_toolkit.validation_failed": "feature_use",
  "ownership_toolkit.registration_completed": "feature_use",
  "ownership_toolkit.content_viewed": "view",
  "ownership_toolkit.tool_opened": "click",
  "ownership_toolkit.pdf_downloaded": "click",
  "ownership_toolkit.back_to_paths": "click",
  // learning circle
  "ownership_learning_circle.selected": "click",
  "ownership_learning_circle.started": "feature_use",
  "ownership_learning_circle.explanation_viewed": "view",
  "ownership_learning_circle.join_clicked": "click",
  "ownership_learning_circle.telegram_opened": "click",
  "ownership_learning_circle.back_to_paths": "click",

  // Talk To Us
  "talk_to_us.viewed": "view",
  "talk_to_us.opened": "click",
  "talk_to_us.closed": "click",
  "talk_to_us.whatsapp_clicked": "click",
  "talk_to_us.call_clicked": "click",
  "talk_to_us.message_selected": "click",
  "talk_to_us.step_completed": "feature_use",
  "talk_to_us.validation_failed": "feature_use",
  "talk_to_us.message_sent": "feature_use",
  "talk_to_us.message_failed": "feature_use",
  "talk_to_us.message_blocked": "feature_use",

  // Feedback
  "feedback.opened": "click",
  "feedback.type_selected": "click",
  "feedback.started": "feature_use",
  "feedback.validation_failed": "feature_use",
  "feedback.submitted": "feature_use",
  "feedback.submission_failed": "feature_use",
  "feedback.confirmation_viewed": "view",
  "feedback.closed": "click",

  // Cookie consent. These must match EXPECTED_EVENT_TYPES in:
  // services/analytics/src/processing/cookie_consent.py
  "cookie_consent.banner_shown": "view",
  "cookie_consent.preferences_opened": "click",
  "cookie_consent.accepted_all": "click",
  "cookie_consent.rejected_all": "click",
  "cookie_consent.preferences_saved": "click",
  "cookie_consent.push_permission_changed": "feature_use",
  "cookie_consent.policy_viewed": "view",
  "cookie_consent.push_preference_changed": "feature_use",
};

// Event-name prefix -> feature. Anything not listed is "work_with_me".
const FEATURE_PREFIXES = [
  ["mentor_me.", "mentor_me"],
  ["delivery_project.", "delivery_project"],
  ["coffee_with_me.", "coffee_with_me"],
  ["ownership_audit.", "ownership_audit"],
  ["ownership_toolkit.", "ownership_toolkit"],
  ["get_quick_wins.", "get_quick_wins"],
  ["talk_to_us.", "talk_to_us"],
  ["feedback.", "feedback"],
  ["cookie_consent.", "cookie_consent"],
] as const;

type AnalyticsFeature = (typeof FEATURE_PREFIXES)[number][1] | "work_with_me";

function featureForEvent(eventName: string): AnalyticsFeature {
  const match = FEATURE_PREFIXES.find(([prefix]) =>
    eventName.startsWith(prefix),
  );

  return match ? match[1] : "work_with_me";
}

interface CustomAnalyticsEventDetail {
  eventName?: string;
  metadata?: Record<string, unknown>;
  sourceRoute?: string;
  destinationRoute?: string;
  journey?: string;
}

interface VisitorRegistration {
  visitor_id: string;
  session_id: string;
}

interface PendingAnalyticsEvent {
  detail: CustomAnalyticsEventDetail;
  sourceRoute: string;
}

const MAX_PENDING_EVENTS = 100;

const pendingAnalyticsEvents: PendingAnalyticsEvent[] = [];

let visitorRegistrationCompleted = false;

/** Consent decisions are the record of what a visitor agreed to. They are always kept. */
function isConsentEvent(eventName: string | undefined): boolean {
  return Boolean(eventName?.startsWith(CONSENT_EVENT_PREFIX));
}

function queuePendingEvent(item: PendingAnalyticsEvent): void {
  if (pendingAnalyticsEvents.length >= MAX_PENDING_EVENTS) {
    pendingAnalyticsEvents.shift();
  }

  pendingAnalyticsEvents.push(item);
}

function configureUnavailableAnalytics(baseUrl: string): void {
  const analyticsConfig = {
    baseUrl,
    visitorId: null,
    sessionId: null,
  };

  configureAnalytics(analyticsConfig);
  configureNavAnalytics(analyticsConfig);
}

function sendCustomAnalyticsEvent(
  detail: CustomAnalyticsEventDetail,
  sourceRoute: string,
): void {
  if (!detail.eventName) {
    return;
  }

  const eventName = detail.eventName;
  const eventType = eventTypeByName[eventName];

  if (!eventType) {
    console.warn("[Analytics] Unrecognized custom analytics event:", eventName);
    return;
  }

  const config = getAnalyticsConfig();

  if (!config?.baseUrl || !config.visitorId) {
    console.warn("[Analytics] Event skipped: visitor session is unavailable.", {
      eventName,
      configured: Boolean(config?.baseUrl),
      hasVisitorId: Boolean(config?.visitorId),
    });
    return;
  }

  const feature = featureForEvent(eventName);

  const journey =
    detail.journey ??
    (feature === "work_with_me" ? "delivery_project" : feature);

  void trackAnalyticsEvent({
    eventName: eventName as AnalyticsEventName,
    eventType,
    visitorId: config.visitorId,
    sessionId: config.sessionId,
    feature,
    journey,
    sourceRoute,
    destinationRoute: detail.destinationRoute,
    metadata: detail.metadata ?? {},
  }).catch((error: unknown) => {
    console.error("[Analytics] Failed to send custom event.", {
      eventName,
      error,
    });
  });
}

function handleCustomAnalyticsEvent(event: Event): void {
  const detail = (event as CustomEvent<CustomAnalyticsEventDetail>).detail;

  if (!detail?.eventName) {
    return;
  }

  const sourceRoute = detail.sourceRoute ?? window.location.pathname;

  // Usage events need the visitor's permission. Consent decisions do not.
  const needsConsent = !isConsentEvent(detail.eventName);
  const decision = getAnalyticsDecision();

  if (needsConsent && decision === "denied") {
    return;
  }

  const waitingForConsent = needsConsent && decision === "undecided";

  if (waitingForConsent || !visitorRegistrationCompleted) {
    if (!normalizedAnalyticsBaseUrl) {
      console.warn("[Analytics] Event skipped: analytics URL is unavailable.", {
        eventName: detail.eventName,
      });
      return;
    }

    // Held in memory only. Nothing is sent until the visitor decides.
    queuePendingEvent({ detail, sourceRoute });

    return;
  }

  sendCustomAnalyticsEvent(detail, sourceRoute);
}

/**
 * Sends what may be sent now, keeps what is still waiting for a decision, and
 * drops usage events once the visitor has said no.
 */
function flushPendingAnalyticsEvents(): void {
  if (!visitorRegistrationCompleted) {
    return;
  }

  const decision = getAnalyticsDecision();

  const queuedEvents = pendingAnalyticsEvents.splice(
    0,
    pendingAnalyticsEvents.length,
  );

  for (const queuedEvent of queuedEvents) {
    if (
      isConsentEvent(queuedEvent.detail.eventName) ||
      decision === "granted"
    ) {
      sendCustomAnalyticsEvent(queuedEvent.detail, queuedEvent.sourceRoute);
    } else if (decision === "undecided") {
      pendingAnalyticsEvents.push(queuedEvent);
    }
    // "denied": the event is dropped.
  }
}

async function registerVisitor(baseUrl: string): Promise<void> {
  const visitorRegistrationUrl = `${baseUrl}/api/visitors`;

  console.info("[Analytics] Registering visitor", {
    url: visitorRegistrationUrl,
  });

  try {
    const response = await fetch(visitorRegistrationUrl, {
      method: "POST",
    });

    console.info("[Analytics] Visitor registration response", {
      url: visitorRegistrationUrl,
      status: response.status,
      ok: response.ok,
    });

    if (!response.ok) {
      throw new Error(
        `Visitor registration failed: ${response.status} ${response.statusText}`,
      );
    }

    const registration: VisitorRegistration = await response.json();

    if (
      typeof registration.visitor_id !== "string" ||
      !registration.visitor_id.trim() ||
      typeof registration.session_id !== "string" ||
      !registration.session_id.trim()
    ) {
      throw new Error(
        "Visitor registration response must contain non-empty visitor_id and session_id strings.",
      );
    }

    configureAnalytics({
      baseUrl,
      visitorId: registration.visitor_id,
      sessionId: registration.session_id,
    });

    configureNavAnalytics({
      baseUrl,
      visitorId: registration.visitor_id,
      sessionId: registration.session_id,
    });

    visitorRegistrationCompleted = true;

    console.info("[Analytics] Visitor registration completed", {
      hasVisitorId: true,
      hasSessionId: true,
    });

    flushPendingAnalyticsEvents();
  } catch (error: unknown) {
    console.error("[Analytics] Visitor registration failed.", {
      url: visitorRegistrationUrl,
      error,
    });

    configureUnavailableAnalytics(baseUrl);

    // Registration failed: queued events cannot be sent without
    // a valid visitor session.
    pendingAnalyticsEvents.length = 0;
    visitorRegistrationCompleted = true;
  }
}

function renderApp(): void {
  const rootElement = document.getElementById("root");

  if (!rootElement) {
    throw new Error('Root element "#root" was not found.');
  }

  createRoot(rootElement).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
}

function initializeApp(): void {
  // Register the listeners before rendering so initial component
  // events can be queued while visitor registration is in progress.
  window.addEventListener("build-me:analytics", handleCustomAnalyticsEvent);

  // When the visitor decides, send, keep or drop what is waiting.
  window.addEventListener(CONSENT_CHANGED_EVENT, flushPendingAnalyticsEvents);

  if (!normalizedAnalyticsBaseUrl) {
    console.warn(
      "[Analytics] VITE_ANALYTICS_URL is missing or empty. Analytics registration was skipped.",
    );

    configureUnavailableAnalytics("");
    visitorRegistrationCompleted = true;
  } else {
    // A safety net: no code path can send usage events without consent.
    installAnalyticsConsentGuard({
      analyticsBaseUrl: normalizedAnalyticsBaseUrl,
      isAnalyticsAllowed: () => getAnalyticsDecision() === "granted",
    });
  }

  // Render independently of analytics initialization.
  renderApp();

  if (normalizedAnalyticsBaseUrl) {
    void registerVisitor(normalizedAnalyticsBaseUrl);
  }
}

try {
  initializeApp();
} catch (error: unknown) {
  console.error("[App] Application initialization failed.", error);
}
