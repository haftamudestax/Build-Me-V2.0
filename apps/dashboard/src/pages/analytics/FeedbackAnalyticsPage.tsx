import { useCallback, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, LinearProgress } from "@mui/material";

import { useApiData } from "../../hooks/useApiData/useApiData";
import { protectedApiGet } from "../../lib/protectedApi";
import {
  PageHeader,
  PeriodSelect,
  QueryError,
  Section,
  SimpleTable,
  StatCard,
  StatGrid,
} from "./AnalyticsParts";
import {
  formatDay,
  formatLabel,
  formatNumber,
  formatPercent,
} from "./analyticsUtils";

const BASE = "/api/admin/analytics/feedback";

interface Summary {
  totals: Record<string, number>;
  kpis: {
    nps_score: number | null;
    promoter_pct: number;
    detractor_pct: number;
    average_rating: number | null;
    resolution_rate: number;
    open_items: number;
  };
}

interface Breakdown {
  by_category: Record<string, number>;
  rating_distribution: Record<string, number>;
  daily: Array<{ day: string; total: number }>;
}

export function FeedbackAnalyticsPage() {
  const [days, setDays] = useState(30);

  const loadSummary = useCallback(
    (signal: AbortSignal) =>
      protectedApiGet<Summary>(`${BASE}/summary`, { query: { days }, signal }),
    [days],
  );

  const loadBreakdown = useCallback(
    (signal: AbortSignal) =>
      protectedApiGet<Breakdown>(`${BASE}/breakdown`, {
        query: { days },
        signal,
      }),
    [days],
  );

  const summary = useApiData(loadSummary);
  const breakdown = useApiData(loadBreakdown);

  const loading = summary.loading || breakdown.loading;
  const error = summary.error ?? breakdown.error;

  function reloadAll(): void {
    summary.reload();
    breakdown.reload();
  }

  const totals = summary.data?.totals ?? {};
  const kpis = summary.data?.kpis;

  const categoryRows = Object.entries(breakdown.data?.by_category ?? {})
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total);

  const ratingRows = Object.entries(breakdown.data?.rating_distribution ?? {})
    .map(([stars, total]) => ({ stars, total }))
    .sort((a, b) => Number(b.stars) - Number(a.stars));

  return (
    <Box component="main">
      <PageHeader
        title="Feedback Analytics"
        description="How customers rate your business, platforms and partners."
        actions={
          <>
            <PeriodSelect value={days} onChange={setDays} />
            <Button
              component={RouterLink}
              to="/dashboard/feedback"
              variant="outlined"
              sx={{ textTransform: "none", fontWeight: 600 }}
            >
              View all feedback
            </Button>
            <Button
              type="button"
              variant="contained"
              onClick={reloadAll}
              disabled={loading}
              sx={{ textTransform: "none", fontWeight: 600 }}
            >
              {loading ? "Loading…" : "Refresh"}
            </Button>
          </>
        }
      />

      {loading && (
        <LinearProgress
          aria-label="Loading feedback analytics"
          sx={{ mb: 2 }}
        />
      )}

      {error && <QueryError message={error} onRetry={reloadAll} />}

      <StatGrid>
        <StatCard
          label="Net Promoter Score"
          value={
            kpis === undefined || kpis.nps_score === null
              ? "—"
              : String(kpis.nps_score)
          }
          hint={`${formatNumber(totals.nps_responses)} responses, from -100 to 100`}
        />
        <StatCard
          label="Average rating"
          value={
            kpis === undefined || kpis.average_rating === null
              ? "—"
              : `${kpis.average_rating} / 5`
          }
          hint={`${formatNumber(totals.rating_responses)} ratings`}
        />
        <StatCard
          label="Feedback received"
          value={formatNumber(totals.total_feedback)}
          hint={`From ${formatNumber(totals.unique_visitors)} visitors`}
        />
        <StatCard
          label="Waiting for review"
          value={formatNumber(kpis?.open_items)}
          hint={`${formatPercent(kpis?.resolution_rate)} resolved`}
        />
      </StatGrid>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            md: "repeat(2, minmax(0, 1fr))",
          },
          columnGap: 3,
        }}
      >
        <Section
          title="Who would recommend you"
          description="Scores of 9 to 10 are promoters, 7 to 8 passives, 0 to 6 detractors."
        >
          <SimpleTable
            label="Net Promoter Score groups"
            rows={[
              {
                name: "Promoters",
                total: totals.promoters ?? 0,
                pct: kpis?.promoter_pct,
              },
              { name: "Passives", total: totals.passives ?? 0, pct: undefined },
              {
                name: "Detractors",
                total: totals.detractors ?? 0,
                pct: kpis?.detractor_pct,
              },
            ]}
            getKey={(row) => row.name}
            columns={[
              { key: "group", header: "Group", render: (row) => row.name },
              {
                key: "total",
                header: "Responses",
                align: "right",
                render: (row) => formatNumber(row.total),
              },
              {
                key: "pct",
                header: "Share",
                align: "right",
                render: (row) => formatPercent(row.pct),
              },
            ]}
          />
        </Section>

        <Section
          title="Star ratings"
          description="How many customers chose each rating."
        >
          <SimpleTable
            label="Rating distribution"
            rows={ratingRows}
            getKey={(row) => row.stars}
            empty="No ratings in this period yet."
            columns={[
              {
                key: "stars",
                header: "Rating",
                render: (row) =>
                  `${row.stars} ${row.stars === "1" ? "star" : "stars"}`,
              },
              {
                key: "total",
                header: "Customers",
                align: "right",
                render: (row) => formatNumber(row.total),
              },
            ]}
          />
        </Section>

        <Section title="By area" description="What the feedback is about.">
          <SimpleTable
            label="Feedback by category"
            rows={categoryRows}
            getKey={(row) => row.name}
            columns={[
              {
                key: "category",
                header: "Area",
                render: (row) => formatLabel(row.name),
              },
              {
                key: "total",
                header: "Feedback",
                align: "right",
                render: (row) => formatNumber(row.total),
              },
            ]}
          />
        </Section>

        <Section title="By type" description="The kind of feedback received.">
          <SimpleTable
            label="Feedback by type"
            rows={[
              { name: "NPS", total: totals.nps_responses ?? 0 },
              { name: "Rating", total: totals.rating_responses ?? 0 },
              { name: "Issue", total: totals.issues ?? 0 },
              { name: "Suggestion", total: totals.suggestions ?? 0 },
              { name: "Complaint", total: totals.complaints ?? 0 },
            ]}
            getKey={(row) => row.name}
            columns={[
              { key: "type", header: "Type", render: (row) => row.name },
              {
                key: "total",
                header: "Feedback",
                align: "right",
                render: (row) => formatNumber(row.total),
              },
            ]}
          />
        </Section>
      </Box>

      <Section title="Day by day">
        <SimpleTable
          label="Daily feedback"
          rows={breakdown.data?.daily ?? []}
          getKey={(row) => row.day}
          columns={[
            { key: "day", header: "Day", render: (row) => formatDay(row.day) },
            {
              key: "total",
              header: "Feedback received",
              align: "right",
              render: (row) => formatNumber(row.total),
            },
          ]}
        />
      </Section>
    </Box>
  );
}
