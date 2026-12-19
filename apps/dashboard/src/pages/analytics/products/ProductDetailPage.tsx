import { useCallback, useState } from "react";
import { Link as RouterLink, Navigate, useParams } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  LinearProgress,
  Paper,
  Typography,
} from "@mui/material";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";

import { useApiData } from "../../../hooks/useApiData/useApiData";
import { BRAND, GRAY } from "../../../theme/dashboardTheme";
import {
  PageHeader,
  PeriodSelect,
  QueryError,
  Section,
  SimpleTable,
  StatCard,
  StatGrid,
} from "../AnalyticsParts";
import { formatDay, formatNumber, formatPercent } from "../analyticsUtils";
import { STAGE_LABELS, formatDuration, leftAtLabel } from "./productLabels";
import { PRODUCTS_PATH } from "./productPaths";
import { fetchProductDetail } from "./productsApi";

const AXIS_TICK = { fill: BRAND.white, fontSize: 12 } as const;

const TOOLTIP_STYLE = {
  backgroundColor: BRAND.black,
  border: `1px solid ${BRAND.darkYellow}`,
  borderRadius: 8,
  color: BRAND.white,
} as const;

const SERIES = [
  { key: "started", name: "Started", color: BRAND.darkYellow },
  { key: "completed", name: "Completed", color: BRAND.lightYellow },
  { key: "abandoned", name: "Abandoned", color: BRAND.white, dash: "6 4" },
] as const;

function ProductDetail({ product }: { product: string }) {
  const [days, setDays] = useState(30);

  const load = useCallback(
    (signal: AbortSignal) => fetchProductDetail(product, days, signal),
    [days, product],
  );

  const detail = useApiData(load);
  const data = detail.data;
  const hasTrend = (data?.daily ?? []).some((day) => day.started > 0);

  return (
    <Box component="main">
      <Button
        component={RouterLink}
        to={PRODUCTS_PATH}
        startIcon={<ArrowBackIcon />}
        sx={{ mb: 1 }}
      >
        All products
      </Button>

      <PageHeader
        title={data?.label ?? "Product"}
        description={data ? data.group : "Loading…"}
        actions={
          <>
            <PeriodSelect value={days} onChange={setDays} />
            <Button
              type="button"
              variant="contained"
              onClick={detail.reload}
              disabled={detail.loading}
            >
              {detail.loading ? "Loading…" : "Refresh"}
            </Button>
          </>
        }
      />

      {detail.loading && (
        <LinearProgress aria-label="Loading product details" sx={{ mb: 2 }} />
      )}

      {detail.error && (
        <QueryError message={detail.error} onRetry={detail.reload} />
      )}

      {data && (
        <>
          <StatGrid>
            <StatCard
              label="Completed"
              value={formatNumber(data.counts.completed)}
              hint={`${formatPercent(data.rates.completion_rate)} of those who started`}
            />
            <StatCard
              label="Abandoned"
              value={formatNumber(data.counts.abandoned)}
              hint={`${formatPercent(data.rates.abandonment_rate)} of those who started`}
            />
            <StatCard
              label="Still in progress"
              value={formatNumber(data.counts.in_progress)}
              hint={`Quiet for under ${data.abandon_after_minutes} minutes`}
            />
            <StatCard
              label="Typical time to finish"
              value={formatDuration(data.median_seconds_to_complete)}
              hint="Median, from starting to completing"
            />
          </StatGrid>

          <Section
            title="Where visitors left"
            description={`The last thing each abandoning visitor did before going quiet for ${data.abandon_after_minutes} minutes.`}
          >
            <SimpleTable
              label="Where abandoning visitors left"
              rows={data.dropoff}
              getKey={(row) => row.event_name}
              empty="No one has abandoned this product in this period."
              columns={[
                {
                  key: "step",
                  header: "Last thing they did",
                  render: (row) => (
                    <span title={row.event_name}>
                      {leftAtLabel(row.event_name)}
                    </span>
                  ),
                },
                {
                  key: "visitors",
                  header: "Visitors",
                  align: "right",
                  render: (row) => formatNumber(row.visitors),
                },
                {
                  key: "share",
                  header: "Share of abandoned",
                  align: "right",
                  render: (row) => formatPercent(row.share_pct),
                },
              ]}
            />
          </Section>

          <Section
            title="The funnel"
            description="How many visitors reached each stage, and how many carried on."
          >
            <SimpleTable
              label="Funnel"
              rows={data.funnel}
              getKey={(row) => row.stage}
              columns={[
                {
                  key: "stage",
                  header: "Stage",
                  render: (row) => STAGE_LABELS[row.stage] ?? row.stage,
                },
                {
                  key: "visitors",
                  header: "Visitors",
                  align: "right",
                  render: (row) => formatNumber(row.visitors),
                },
                {
                  key: "previous",
                  header: "Of the stage before",
                  align: "right",
                  render: (row) =>
                    row.from_previous_pct === null
                      ? "—"
                      : formatPercent(row.from_previous_pct),
                },
                {
                  key: "first",
                  header: "Of the first stage",
                  align: "right",
                  render: (row) =>
                    row.from_first_pct === null
                      ? "—"
                      : formatPercent(row.from_first_pct),
                },
              ]}
            />

            {!data.viewed_tracked && (
              <Alert severity="info" sx={{ mt: 2 }}>
                The website does not record when this product is viewed, so the
                funnel starts at Clicked.
              </Alert>
            )}

            <Box
              component="dl"
              sx={{
                m: 0,
                mt: 2,
                display: "grid",
                gridTemplateColumns: {
                  xs: "minmax(0, 1fr)",
                  sm: "repeat(3, minmax(0, 1fr))",
                },
                gap: 2,
              }}
            >
              {[
                {
                  label: "Left before clicking",
                  value:
                    data.leaks.left_before_clicking === null
                      ? "Not tracked"
                      : formatNumber(data.leaks.left_before_clicking),
                },
                {
                  label: "Clicked but never started",
                  value: formatNumber(data.leaks.left_before_starting),
                },
                {
                  label: "Started but abandoned",
                  value: formatNumber(data.leaks.abandoned),
                },
              ].map((item) => (
                <Box key={item.label}>
                  <Typography
                    component="dt"
                    variant="caption"
                    color="text.secondary"
                  >
                    {item.label}
                  </Typography>
                  <Typography
                    component="dd"
                    sx={{ m: 0, fontWeight: 800, fontSize: "1.25rem" }}
                  >
                    {item.value}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Section>

          <Section
            title="Day by day"
            description="Grouped by the day each visitor started."
          >
            <Paper
              variant="outlined"
              sx={{
                p: 2.5,
                bgcolor: BRAND.black,
                color: BRAND.white,
                borderColor: BRAND.black,
              }}
            >
              {hasTrend ? (
                <Box
                  role="img"
                  aria-label={`Line chart of visitors who started, completed and abandoned ${data.label} each day.`}
                  sx={{ width: "100%", height: 260 }}
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={data.daily}
                      margin={{ top: 8, right: 16, bottom: 0, left: -8 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(255, 255, 255, 0.18)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="day"
                        tickFormatter={formatDay}
                        minTickGap={24}
                        tick={AXIS_TICK}
                        stroke={GRAY.mid}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={AXIS_TICK}
                        width={44}
                        stroke={GRAY.mid}
                      />
                      <Tooltip
                        labelFormatter={(label) => formatDay(String(label))}
                        contentStyle={TOOLTIP_STYLE}
                        labelStyle={{ color: BRAND.white }}
                        itemStyle={{ color: BRAND.white }}
                      />
                      <Legend
                        formatter={(value: string) => (
                          <span style={{ color: BRAND.white }}>{value}</span>
                        )}
                      />
                      {SERIES.map((item) => (
                        <Line
                          key={item.key}
                          type="monotone"
                          dataKey={item.key}
                          name={item.name}
                          stroke={item.color}
                          strokeWidth={2.5}
                          strokeDasharray={
                            "dash" in item ? item.dash : undefined
                          }
                          dot={false}
                        />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </Box>
              ) : (
                <Box
                  sx={{ minHeight: 160, display: "grid", placeItems: "center" }}
                >
                  <Typography
                    variant="body2"
                    sx={{ color: "rgba(255, 255, 255, 0.75)" }}
                  >
                    No one has started this product in this period yet.
                  </Typography>
                </Box>
              )}
            </Paper>
          </Section>
        </>
      )}
    </Box>
  );
}

export function ProductDetailPage() {
  const { product } = useParams<{ product: string }>();

  if (!product) {
    return <Navigate to={PRODUCTS_PATH} replace />;
  }

  // `key` starts the page afresh when the administrator opens another product.
  return <ProductDetail key={product} product={product} />;
}
