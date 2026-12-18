import { useCallback, useState, type ReactNode } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  LinearProgress,
  Paper,
  Typography,
} from "@mui/material";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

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
import { formatNumber, formatPercent } from "../analyticsUtils";
import { productPath } from "./productPaths";
import { sortByAbandoned } from "./productSorting";
import { fetchProductsSummary } from "./productsApi";

const AXIS_TICK = { fill: BRAND.white, fontSize: 12 } as const;

const TOOLTIP_STYLE = {
  backgroundColor: BRAND.black,
  border: `1px solid ${BRAND.darkYellow}`,
  borderRadius: 8,
  color: BRAND.white,
} as const;

function legendText(value: string): ReactNode {
  return <span style={{ color: BRAND.white }}>{value}</span>;
}

export function ProductsPage() {
  const [days, setDays] = useState(30);

  const load = useCallback(
    (signal: AbortSignal) => fetchProductsSummary(days, signal),
    [days],
  );

  const summary = useApiData(load);
  const data = summary.data;
  const totals = data?.totals;
  const products = sortByAbandoned(data?.products ?? []);
  const used = products.filter((product) => product.started > 0);

  return (
    <Box component="main">
      <PageHeader
        title="Product Analytics"
        description="Where visitors finish, and where they leave."
        actions={
          <>
            <PeriodSelect value={days} onChange={setDays} />
            <Button
              type="button"
              variant="contained"
              onClick={summary.reload}
              disabled={summary.loading}
            >
              {summary.loading ? "Loading…" : "Refresh"}
            </Button>
          </>
        }
      />

      {summary.loading && (
        <LinearProgress aria-label="Loading product analytics" sx={{ mb: 2 }} />
      )}

      {summary.error && (
        <QueryError message={summary.error} onRetry={summary.reload} />
      )}

      <Alert severity="info" sx={{ mb: 3 }}>
        A visitor <strong>abandons</strong> when they start and then stay quiet
        for {data?.abandon_after_minutes ?? 30} minutes without finishing. Until
        then they count as in progress. Figures cover visitors who allowed
        analytics, and one visitor can appear under more than one product.
      </Alert>

      <StatGrid>
        <StatCard
          label="Completed"
          value={formatNumber(totals?.completed)}
          hint={`${formatPercent(totals?.rates.completion_rate)} of those who started`}
        />
        <StatCard
          label="Abandoned"
          value={formatNumber(totals?.abandoned)}
          hint={`${formatPercent(totals?.rates.abandonment_rate)} of those who started`}
        />
        <StatCard
          label="Started"
          value={formatNumber(totals?.started)}
          hint={`${formatNumber(totals?.clicked)} clicked first`}
        />
        <StatCard
          label="Still in progress"
          value={formatNumber(totals?.in_progress)}
          hint="Not counted as abandoned yet"
        />
      </StatGrid>

      <Section
        title="Completed and abandoned by product"
        description="Visitors who started each product, split by how it ended."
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
          {used.length === 0 ? (
            <Box sx={{ minHeight: 160, display: "grid", placeItems: "center" }}>
              <Typography
                variant="body2"
                sx={{ color: "rgba(255, 255, 255, 0.75)" }}
              >
                No one has started a product in this period yet.
              </Typography>
            </Box>
          ) : (
            <Box
              role="img"
              aria-label={`Bar chart of completed and abandoned visitors: ${used
                .map(
                  (product) =>
                    `${product.label} ${product.completed} completed, ${product.abandoned} abandoned`,
                )
                .join("; ")}.`}
              sx={{
                width: "100%",
                height: Math.max(240, used.length * 56 + 70),
              }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={used}
                  layout="vertical"
                  margin={{ top: 8, right: 24, bottom: 0, left: 8 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255, 255, 255, 0.18)"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={AXIS_TICK}
                    stroke={GRAY.mid}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={170}
                    tick={AXIS_TICK}
                    stroke={GRAY.mid}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    labelStyle={{ color: BRAND.white }}
                    itemStyle={{ color: BRAND.white }}
                    cursor={{ fill: "rgba(255, 255, 255, 0.08)" }}
                  />
                  <Legend formatter={legendText} />
                  <Bar
                    dataKey="completed"
                    name="Completed"
                    fill={BRAND.lightYellow}
                  />
                  <Bar
                    dataKey="abandoned"
                    name="Abandoned"
                    fill={BRAND.white}
                  />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          )}
        </Paper>
      </Section>

      <Section
        title="Every product"
        description="Sorted by most abandoned. Open one to see where visitors leave."
      >
        <SimpleTable
          label="Product analytics"
          rows={products}
          getKey={(row) => row.key}
          empty="No data yet."
          columns={[
            {
              key: "product",
              header: "Product",
              render: (row) => (
                <Box>
                  <Typography
                    component={RouterLink}
                    to={productPath(row.key)}
                    variant="body2"
                    sx={{ fontWeight: 700, color: "inherit" }}
                  >
                    {row.label}
                  </Typography>
                  <Typography variant="caption">{row.group}</Typography>
                </Box>
              ),
            },
            {
              key: "viewed",
              header: "Viewed",
              align: "right",
              render: (row) =>
                !row.viewed_tracked ? (
                  "Not tracked"
                ) : (
                  <Box>
                    {formatNumber(row.viewed)}
                    {row.views_incomplete && (
                      <Typography
                        variant="caption"
                        sx={{
                          color: "var(--color-light-yellow)",
                          display: "block",
                        }}
                      >
                        {formatNumber(row.viewed_recorded)} recorded
                      </Typography>
                    )}
                  </Box>
                ),
            },
            {
              key: "clicked",
              header: "Clicked",
              align: "right",
              render: (row) => formatNumber(row.clicked),
            },
            {
              key: "started",
              header: "Started",
              align: "right",
              render: (row) => formatNumber(row.started),
            },
            {
              key: "completed",
              header: "Completed",
              align: "right",
              render: (row) => <strong>{formatNumber(row.completed)}</strong>,
            },
            {
              key: "abandoned",
              header: "Abandoned",
              align: "right",
              render: (row) => <strong>{formatNumber(row.abandoned)}</strong>,
            },
            {
              key: "completion",
              header: "Completion rate",
              align: "right",
              render: (row) => formatPercent(row.rates.completion_rate),
            },
            {
              key: "abandonment",
              header: "Abandonment rate",
              align: "right",
              render: (row) => formatPercent(row.rates.abandonment_rate),
            },
            {
              key: "details",
              header: "Details",
              render: (row) => (
                <Button
                  component={RouterLink}
                  to={productPath(row.key)}
                  size="small"
                  aria-label={`Details for ${row.label}`}
                >
                  Open
                </Button>
              ),
            },
          ]}
        />
      </Section>
    </Box>
  );
}
