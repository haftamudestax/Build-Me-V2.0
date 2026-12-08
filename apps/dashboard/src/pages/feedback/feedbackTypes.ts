export const FEEDBACK_TYPES = [
  "nps",
  "rating",
  "issue",
  "suggestion",
  "complaint",
] as const;

export const FEEDBACK_CATEGORIES = ["business", "platforms", "partners"] as const;

export const FEEDBACK_STATUSES = [
  "submitted",
  "reviewed",
  "approved",
  "rejected",
  "resolved",
] as const;

export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export interface AdminFeedback {
  id: string;
  visitorId: string;
  type: string;
  status: string;
  name: string | null;
  email: string | null;
  category: string | null;
  rating: number | null;
  npsScore: number | null;
  comments: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FeedbackListResult {
  items: AdminFeedback[];
  total: number;
  limit: number;
  offset: number;
}

export interface FeedbackListFilters {
  limit: number;
  offset: number;
  type: string;
  status: string;
  category: string;
  search: string;
}

export const STATUS_CHIP_COLOR = {
  submitted: "warning",
  reviewed: "info",
  approved: "success",
  rejected: "error",
  resolved: "primary",
} as const;

export function statusColor(
  status: string,
): "warning" | "info" | "success" | "error" | "primary" | "default" {
  return STATUS_CHIP_COLOR[status as keyof typeof STATUS_CHIP_COLOR] ?? "default";
}

export function typeLabel(type: string): string {
  return type === "nps" ? "NPS" : type.charAt(0).toUpperCase() + type.slice(1);
}

/** "4 / 5" for a rating, "9 / 10" for an NPS answer, a dash for text feedback. */
export function scoreLabel(feedback: AdminFeedback): string {
  if (feedback.type === "rating" && feedback.rating !== null) {
    return `${feedback.rating} / 5`;
  }

  if (feedback.type === "nps" && feedback.npsScore !== null) {
    return `${feedback.npsScore} / 10`;
  }

  return "—";
}

export function npsGroup(score: number): string {
  if (score >= 9) return "Promoter";
  if (score >= 7) return "Passive";

  return "Detractor";
}