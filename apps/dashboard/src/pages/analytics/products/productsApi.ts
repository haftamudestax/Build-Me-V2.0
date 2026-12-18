import { protectedApiGet } from "../../../lib/protectedApi";

const BASE = "/api/admin/analytics/products";

export interface ProductRates {
  completion_rate: number;
  abandonment_rate: number;
  in_progress_rate: number;
  /** Null when the website does not record a view for this product. */
  click_rate: number | null;
  start_rate: number;
  conversion_rate: number;
}

export interface ProductCounts {
  /** Visitors who saw it. This also counts visitors who clicked, because they must have seen it. */
  viewed: number;
  /** Views the website really recorded. Lower than "viewed" when views are missing. */
  viewed_recorded: number;
  clicked: number;
  started: number;
  completed: number;
  abandoned: number;
  in_progress: number;
}

export interface ProductRow extends ProductCounts {
  key: string;
  label: string;
  group: string;
  viewed_tracked: boolean;
  /** True when some visitors have no recorded view. */
  views_incomplete: boolean;
  rates: ProductRates;
}

/** The totals row is a sum of products, so it has no "recorded" count. */
export type ProductTotals = Omit<ProductCounts, "viewed_recorded"> & {
  rates: ProductRates;
};

export interface ProductsSummary {
  abandon_after_minutes: number;
  totals: ProductTotals;
  products: ProductRow[];
}

export interface FunnelStage {
  stage: string;
  visitors: number;
  from_previous_pct: number | null;
  from_first_pct: number | null;
}

export interface DropoffRow {
  event_name: string;
  visitors: number;
  share_pct: number;
}

export interface ProductDetail {
  key: string;
  label: string;
  group: string;
  viewed_tracked: boolean;
  /** True when some visitors have no recorded view. */
  views_incomplete: boolean;
  abandon_after_minutes: number;
  counts: ProductCounts;
  rates: ProductRates;
  funnel: FunnelStage[];
  leaks: {
    left_before_clicking: number | null;
    left_before_starting: number;
    abandoned: number;
  };
  dropoff: DropoffRow[];
  median_seconds_to_complete: number | null;
  daily: Array<{
    day: string;
    started: number;
    completed: number;
    abandoned: number;
  }>;
}

export function fetchProductsSummary(
  days: number,
  signal: AbortSignal,
): Promise<ProductsSummary> {
  return protectedApiGet<ProductsSummary>(`${BASE}/summary`, {
    query: { days },
    signal,
  });
}

export function fetchProductDetail(
  product: string,
  days: number,
  signal: AbortSignal,
): Promise<ProductDetail> {
  return protectedApiGet<ProductDetail>(`${BASE}/detail`, {
    query: { product, days },
    signal,
  });
}