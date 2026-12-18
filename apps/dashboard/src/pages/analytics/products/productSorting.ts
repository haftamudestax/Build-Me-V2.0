import type { ProductRow } from "./productsApi";

/** The most abandoned first, because that is where to look. */
export function sortByAbandoned(products: readonly ProductRow[]): ProductRow[] {
  return [...products].sort(
    (a, b) => b.abandoned - a.abandoned || b.completed - a.completed,
  );
}