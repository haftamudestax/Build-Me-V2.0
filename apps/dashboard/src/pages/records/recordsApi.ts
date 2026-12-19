import { protectedApiGet } from "../../lib/protectedApi";

export interface RecordsResponse {
  items: Array<Record<string, unknown>>;
  total: number;
  limit: number;
  offset: number;
  columns: string[];
  statusColumn: string | null;
  typeColumn: string | null;
  statuses: string[];
  types: string[];
}

export interface RecordsFilters {
  limit: number;
  offset: number;
  search: string;
  status: string;
  type: string;
}

export async function fetchRecords(
  endpoint: string,
  filters: RecordsFilters,
  signal: AbortSignal,
): Promise<RecordsResponse> {
  const response = await protectedApiGet<{ data: RecordsResponse }>(endpoint, {
    query: {
      limit: filters.limit,
      offset: filters.offset,
      search: filters.search || undefined,
      status: filters.status || undefined,
      type: filters.type || undefined,
    },
    signal,
  });

  return response.data;
}