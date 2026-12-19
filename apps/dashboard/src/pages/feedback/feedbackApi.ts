import {
  protectedApiDelete,
  protectedApiGet,
  protectedApiPatch,
} from "../../lib/protectedApi";
import type {
  AdminFeedback,
  FeedbackListFilters,
  FeedbackListResult,
  FeedbackStatus,
} from "./feedbackTypes";

const BASE = "/api/admin/feedback";

interface Envelope<T> {
  data: T;
}

export async function fetchFeedbackList(
  filters: FeedbackListFilters,
  signal: AbortSignal,
): Promise<FeedbackListResult> {
  const response = await protectedApiGet<Envelope<FeedbackListResult>>(BASE, {
    query: {
      limit: filters.limit,
      offset: filters.offset,
      type: filters.type || undefined,
      status: filters.status || undefined,
      category: filters.category || undefined,
      search: filters.search || undefined,
    },
    signal,
  });

  return response.data;
}

export async function setFeedbackStatus(
  id: string,
  status: FeedbackStatus,
): Promise<AdminFeedback> {
  const response = await protectedApiPatch<Envelope<AdminFeedback>>(
    `${BASE}/${id}/status`,
    { body: { status } },
  );

  return response.data;
}

export async function removeFeedback(id: string): Promise<void> {
  await protectedApiDelete<Envelope<{ id: string }>>(`${BASE}/${id}`);
}