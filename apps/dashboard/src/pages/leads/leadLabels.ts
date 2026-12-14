import { formatLabel } from "../analytics/analyticsUtils";

export type LeadSource = "quick_wins" | "referral" | "talk_to_us";

export const LEAD_SOURCES: readonly LeadSource[] = [
  "quick_wins",
  "referral",
  "talk_to_us",
];

const SOURCE_LABELS: Record<LeadSource, string> = {
  quick_wins: "Quick Wins",
  referral: "Referrals",
  talk_to_us: "Talk To Us",
};

export function sourceLabel(source: string): string {
  return SOURCE_LABELS[source as LeadSource] ?? formatLabel(source);
}

/** "Quick Wins · Ownership Toolkit" when the lead says which kind. */
export function sourceWithOrigin(source: string, origin: string | null): string {
  return origin
    ? `${sourceLabel(source)} · ${formatLabel(origin)}`
    : sourceLabel(source);
}

/** What the lead is about: the context, then the message. */
export function aboutText(lead: {
  context: string | null;
  message: string | null;
}): string {
  const parts = [lead.context, lead.message]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part));

  return parts.length > 0 ? parts.join(" — ") : "—";
}

export function sumTotals(items: ReadonlyArray<{ total: number }>): number {
  return items.reduce((all, item) => all + item.total, 0);
}