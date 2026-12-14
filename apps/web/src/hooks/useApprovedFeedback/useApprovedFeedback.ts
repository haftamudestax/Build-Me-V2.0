import { useEffect, useState } from "react";

import { fetchApprovedFeedback } from "../../utils/approvedFeedback";
import type { Testimonial } from "../../utils/testimonialsData";

/**
 * Approved feedback for the Testimonials section. If the request fails, the
 * section simply shows the testimonials it already has.
 */
export function useApprovedFeedback(): {
  items: Testimonial[];
  loading: boolean;
} {
  const [items, setItems] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    fetchApprovedFeedback(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setItems(result);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;

        console.warn("[Testimonials] Could not load approved feedback.", error);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  return { items, loading };
}