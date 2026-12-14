import type { Rating, Testimonial } from "./testimonialsData";

interface ApprovedFeedbackItem {
  id: string;
  type: "rating" | "nps";
  category: string | null;
  rating: number | null;
  quote: string;
  displayName: string;
  createdAt: string;
}

const APPROVED_FEEDBACK_ENDPOINT = "/api/feedback/approved?limit=24";

const CATEGORY_ROLES: Record<string, string> = {
  business: "Feedback on the business",
  platforms: "Feedback on the platforms",
  partners: "Feedback on partners",
};

const DEFAULT_ROLE = "Website visitor";

function isRating(value: unknown): value is Rating {
  return (
    value === 1 || value === 2 || value === 3 || value === 4 || value === 5
  );
}

function isApprovedFeedbackItem(value: unknown): value is ApprovedFeedbackItem {
  if (typeof value !== "object" || value === null) return false;

  const item = value as Record<string, unknown>;

  return (
    typeof item.id === "string" &&
    (item.type === "rating" || item.type === "nps") &&
    typeof item.quote === "string" &&
    item.quote.trim() !== "" &&
    typeof item.displayName === "string" &&
    typeof item.createdAt === "string"
  );
}

/** Turns approved feedback into a testimonial card. */
export function feedbackToTestimonial(item: ApprovedFeedbackItem): Testimonial {
  return {
    id: `feedback-${item.id}`,
    author: item.displayName,
    role: (item.category && CATEGORY_ROLES[item.category]) || DEFAULT_ROLE,
    quote: item.quote,
    // Only star ratings count toward the average. NPS answers have no stars.
    ...(item.type === "rating" && isRating(item.rating)
      ? { rating: item.rating }
      : {}),
    date: item.createdAt.slice(0, 10),
  };
}

/** Approved feedback from the API, ready for the Testimonials section. */
export async function fetchApprovedFeedback(
  signal?: AbortSignal,
): Promise<Testimonial[]> {
  const response = await fetch(APPROVED_FEEDBACK_ENDPOINT, {
    headers: { Accept: "application/json" },
    signal,
  });

  if (!response.ok) {
    throw new Error(`Approved feedback request failed (${response.status}).`);
  }

  const body: unknown = await response.json();

  const items =
    typeof body === "object" &&
    body !== null &&
    "data" in body &&
    typeof body.data === "object" &&
    body.data !== null &&
    "items" in body.data &&
    Array.isArray(body.data.items)
      ? body.data.items
      : [];

  return items.filter(isApprovedFeedbackItem).map(feedbackToTestimonial);
}