import { protectedApiGet } from "../../lib/protectedApi";
import type { LeadSource } from "./leadLabels";

export interface LeadItem {
  key: string;
  id: string;
  source: LeadSource;
  name: string | null;
  email: string | null;
  status: string | null;
  origin: string | null;
  context: string | null;
  message: string | null;
  reference: string | null;
  createdAt: string | null;
  details: Record<string, unknown>;
}

export interface LeadsResult {
  items: LeadItem[];
  total: number;
  limit: number;
  offset: number;
  sources: Array<{ source: LeadSource; total: number }>;
  statuses: Array<{ value: string; total: number }>;
  origins: Array<{ value: string; total: number }>;
  unavailable: LeadSource[];
}

export interface LeadsFilters {
  limit: number;
  offset: number;
  /** Empty means all sources. */
  source: LeadSource | "";
  status: string;
  origin: string;
  search: string;
  /** Empty means all time. */
  days: string;
}

export async function fetchLeads(
  filters: LeadsFilters,
  signal: AbortSignal,
): Promise<LeadsResult> {
  const response = await protectedApiGet<{ data: LeadsResult }>(
    "/api/admin/leads",
    {
      query: {
        limit: filters.limit,
        offset: filters.offset,
        source: filters.source || undefined,
        status: filters.status || undefined,
        origin: filters.origin || undefined,
        search: filters.search || undefined,
        days: filters.days || undefined,
      },
      signal,
    },
  );

  return response.data;
}