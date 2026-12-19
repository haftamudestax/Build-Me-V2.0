export type FeedbackType =
  | "rating"
  | "nps"
  | "issue"
  | "suggestion"
  | "complaint";

export type FeedbackCategory = "business" | "platforms" | "partners";

export interface FeedbackSubmission {
  visitorId: string;
  type: FeedbackType;
  category?: FeedbackCategory;
  name: string;
  email: string;
  rating?: number;
  npsScore?: number;
  comments?: string;
}

interface FeedbackResponse {
  data?: {
    id?: string;
    reference?: string;
    type?: string;
    status?: string;
    createdAt?: string;
  };
  error?: string;
  message?: string;
}

/** The reasons analytics accepts for a failed submission. */
export type FeedbackSubmitErrorCode =
  | "network"
  | "timeout"
  | "rejected"
  | "unknown";

export class FeedbackSubmitError extends Error {
  readonly code: FeedbackSubmitErrorCode;

  constructor(code: FeedbackSubmitErrorCode, message: string) {
    super(message);
    this.name = "FeedbackSubmitError";
    this.code = code;
  }
}

const FEEDBACK_ENDPOINT = "/api/feedback";
const REQUEST_TIMEOUT_MS = 15_000;

/** Sends the feedback and returns its reference. */
export async function submitFeedback(
  payload: FeedbackSubmission,
  idempotencyKey: string,
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(FEEDBACK_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const result = (await response
      .json()
      .catch(() => ({}))) as FeedbackResponse;

    if (!response.ok) {
      throw new FeedbackSubmitError(
        "rejected",
        result.message ||
          result.error ||
          "We couldn't submit your feedback. Please try again.",
      );
    }

    const reference = result.data?.reference || result.data?.id;

    if (!reference) {
      throw new FeedbackSubmitError(
        "unknown",
        "The feedback response did not include a reference.",
      );
    }

    return reference;
  } catch (error) {
    if (error instanceof FeedbackSubmitError) throw error;

    if (error instanceof DOMException && error.name === "AbortError") {
      throw new FeedbackSubmitError(
        "timeout",
        "This is taking too long. Please check your connection and try again.",
      );
    }

    throw new FeedbackSubmitError(
      "network",
      "We couldn't reach the server. Please check your connection and try again.",
    );
  } finally {
    clearTimeout(timer);
  }
}