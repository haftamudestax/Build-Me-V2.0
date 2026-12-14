import { protectedApiGet } from "../../lib/protectedApi";

export interface OverviewCount {
  total: number | null;
  recent: number | null;
}

export interface DashboardOverview {
  period: { days: number; start: string; end: string };
  cards: {
    visitors: OverviewCount;
    events: OverviewCount;
    feedback: OverviewCount & { open: number | null };
    bookings: OverviewCount;
    leads: OverviewCount;
    users: OverviewCount;
  };
  daily: Array<{
    day: string;
    events: number;
    visitors: number;
    feedback: number;
    bookings: number;
    leads: number;
  }>;
  feedbackByStatus: Record<string, number>;
  unavailable: string[];
}

export type DailyPoint = DashboardOverview["daily"][number];

export async function fetchOverview(
  days: number,
  signal: AbortSignal,
): Promise<DashboardOverview> {
  const response = await protectedApiGet<{ data: DashboardOverview }>(
    "/api/admin/overview",
    { query: { days }, signal },
  );

  return response.data;
}