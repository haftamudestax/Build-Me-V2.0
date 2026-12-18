export const PRODUCTS_PATH = "/dashboard/analytics/products";

export function productPath(key: string): string {
  return `${PRODUCTS_PATH}/${encodeURIComponent(key)}`;
}