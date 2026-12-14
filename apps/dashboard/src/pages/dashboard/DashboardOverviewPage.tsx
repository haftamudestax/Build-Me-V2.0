import {
  useCallback,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  LinearProgress,
  Paper,
  Typography,
} from "@mui/material";
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import ChatBubbleOutlinedIcon from "@mui/icons-material/ChatBubbleOutlined";
import InsightsOutlinedIcon from "@mui/icons-material/InsightsOutlined";
import PeopleOutlinedIcon from "@mui/icons-material/PeopleOutlined";
import TimelineIcon from "@mui/icons-material/Timeline";
import TrackChangesIcon from "@mui/icons-material/TrackChanges";

import { useApiData } from "../../hooks/useApiData/useApiData";
import { BRAND, GRAY } from "../../theme/dashboardTheme";
import {
  PageHeader,
  PeriodSelect,
  QueryError,
} from "../analytics/AnalyticsParts";

import {
  formatDay,
  formatLabel,
  formatNumber,
} from "../analytics/analyticsUtils";
import { fetchOverview, type DailyPoint } from "./overviewApi";
import { EVENTS_PATH } from "../events/eventPaths";

interface SummaryCardProps {
  label: string;
  caption: string;
  total: number | null | undefined;
  detail: string | null;
  to: string;
  icon: ReactNode;
}

interface Series {
  key: keyof DailyPoint;
  name: string;
  color: string;
  dash?: string;
}

interface ChartPanelProps {
  title: string;
  description: string;
  empty: string | null;
  ariaLabel: string;
  children: ReactElement;
}

const CHART_HEIGHT = 260;

const ACTIVITY_SERIES: Series[] = [
  { key: "events", name: "Events", color: BRAND.lightYellow },
  { key: "visitors", name: "Visitors", color: BRAND.white, dash: "6 4" },
];

const NEW_SERIES: Series[] = [
  { key: "feedback", name: "Feedback", color: BRAND.lightYellow },
  { key: "bookings", name: "Bookings", color: BRAND.white },
  { key: "leads", name: "Leads", color: BRAND.darkYellow, dash: "6 4" },
];

const STATUS_FILL: Record<string, string> = {
  submitted: BRAND.lightYellow,
  reviewed: BRAND.darkYellow,
  approved: BRAND.white,
  rejected: GRAY.mid,
  resolved: GRAY.light,
};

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

function SummaryCard({
  label,
  caption,
  total,
  detail,
  to,
  icon,
}: SummaryCardProps) {
  return (
    <Card
      variant="outlined"
      sx={{
        height: "100%",
        border: `2px solid ${BRAND.lightYellow}`,
        transition: "border-color 160ms ease, box-shadow 160ms ease",
        "&:hover": {
          borderTopColor: BRAND.darkYellow,
          boxShadow: "0 6px 18px rgba(0, 0, 0, 0.12)",
          backgroundColor: "var(--color-light-yellow)",
        },
      }}
    >
      <CardActionArea
        component={RouterLink}
        to={to}
        aria-label={`${label}: ${formatNumber(total)} ${caption}. Open ${label}.`}
        sx={{ height: "100%" }}
      >
        <CardContent sx={{ display: "flex", gap: 2, alignItems: "flex-start" }}>
          <Box
            aria-hidden="true"
            sx={{
              display: "grid",
              placeItems: "center",
              width: 48,
              height: 48,
              flexShrink: 0,
              borderRadius: 2,
              bgcolor: BRAND.lightYellow,
              color: BRAND.black,
            }}
          >
            {icon}
          </Box>

          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" color="text.secondary">
              {label}
            </Typography>
            <Typography
              component="p"
              sx={{ fontSize: "1.875rem", fontWeight: 800, lineHeight: 1.2 }}
            >
              {formatNumber(total)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {caption}
            </Typography>
            {detail && (
              <Typography variant="body2" sx={{ mt: 0.75, fontWeight: 600 }}>
                {detail}
              </Typography>
            )}
          </Box>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}

function ChartPanel({
  title,
  description,
  empty,
  ariaLabel,
  children,
}: ChartPanelProps) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2.5,
        minWidth: 0,
        bgcolor: BRAND.black,
        color: BRAND.white,
        borderColor: BRAND.black,
      }}
    >
      <Typography component="h2" variant="h6" sx={{ fontWeight: 700 }}>
        {title}
      </Typography>
      <Typography
        variant="body2"
        sx={{ mb: 2, color: "rgba(255, 255, 255, 0.75)" }}
      >
        {description}
      </Typography>

      {empty ? (
        <Box
          sx={{ height: CHART_HEIGHT, display: "grid", placeItems: "center" }}
        >
          <Typography
            variant="body2"
            sx={{ color: "rgba(255, 255, 255, 0.75)" }}
          >
            {empty}
          </Typography>
        </Box>
      ) : (
        <Box
          role="img"
          aria-label={ariaLabel}
          sx={{ width: "100%", height: CHART_HEIGHT }}
        >
          <ResponsiveContainer width="100%" height="100%">
            {children}
          </ResponsiveContainer>
        </Box>
      )}
    </Paper>
  );
}

function TrendChart({
  data,
  series,
}: {
  data: DailyPoint[];
  series: Series[];
}) {
  return (
    <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: -8 }}>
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
      <Legend formatter={legendText} />
      {series.map((item) => (
        <Line
          key={item.key}
          type="monotone"
          dataKey={item.key}
          name={item.name}
          stroke={item.color}
          strokeWidth={2.5}
          strokeDasharray={item.dash}
          dot={false}
        />
      ))}
    </LineChart>
  );
}

export function DashboardOverviewPage() {
  const [days, setDays] = useState(30);

  const load = useCallback(
    (signal: AbortSignal) => fetchOverview(days, signal),
    [days],
  );

  const overview = useApiData(load);

  const data = overview.data;
  const cards = data?.cards;

  function inPeriod(
    count: number | null | undefined,
    what: string,
  ): string | null {
    return count === null || count === undefined
      ? null
      : `${formatNumber(count)} ${what} in the last ${days} days`;
  }

  const summaryCards: SummaryCardProps[] = [
    {
      label: "Leads",
      caption: "Total leads",
      total: cards?.leads.total,
      detail: inPeriod(cards?.leads.recent, "new"),
      to: "/dashboard/leads",
      icon: <TrackChangesIcon />,
    },
    {
      label: "Bookings",
      caption: "Total bookings",
      total: cards?.bookings.total,
      detail: inPeriod(cards?.bookings.recent, "new"),
      to: "/dashboard/bookings",
      icon: <CalendarMonthOutlinedIcon />,
    },
    {
      label: "Feedbacks",
      caption: "Feedback received",
      total: cards?.feedback.total,
      detail:
        cards?.feedback.open === null || cards?.feedback.open === undefined
          ? null
          : `${formatNumber(cards.feedback.open)} waiting for review`,
      to: "/dashboard/feedback",
      icon: <ChatBubbleOutlinedIcon />,
    },
    {
      label: "Analytics",
      caption: "Total visitors",
      total: cards?.visitors.total,
      detail: inPeriod(cards?.visitors.recent, "active"),
      to: "/dashboard/analytics",
      icon: <InsightsOutlinedIcon />,
    },

    {
      label: "Events",
      caption: "Tracked events",
      total: cards?.events.total,
      detail: inPeriod(cards?.events.recent, "tracked"),
      to: EVENTS_PATH,
      icon: <TimelineIcon />,
    },
    {
      label: "Manage Users",
      caption: "Total users",
      total: cards?.users.total,
      detail: inPeriod(cards?.users.recent, "new"),
      to: "/dashboard/users",
      icon: <PeopleOutlinedIcon />,
    },
  ];

  const daily = data?.daily ?? [];
  const hasActivity = daily.some(
    (point) => point.events > 0 || point.visitors > 0,
  );
  const hasNew = daily.some(
    (point) => point.feedback > 0 || point.bookings > 0 || point.leads > 0,
  );

  const statusData = Object.entries(data?.feedbackByStatus ?? {})
    .filter(([, value]) => value > 0)
    .map(([key, value]) => ({ key, name: formatLabel(key), value }));

  const unavailable = data?.unavailable ?? [];

  return (
    <Box component="main">
      <PageHeader
        title={
          <Box
            component="span"
            sx={{
              display: "inline-block",
              color: "var(--color-light-yellow)",
              backgroundColor: "rgba(255, 215, 0, 0.08)",
              border: "1px solid var(--color-dark-yellow)",
              borderRadius: "999px",
              fontStyle: "normal",
              fontSize: { xs: "1.25rem", sm: "1.65rem", md: "2rem" },
              fontWeight: 700,
              lineHeight: 1.25,
              letterSpacing: "-0.02em",
              px: 2.5,
              py: 1,
              mt: 0.75,
            }}
          >
            General Over View
          </Box>
        }
        description={
          <Box
            component="span"
            sx={{
              color: "var(--color-dark-yellow)",
              fontStyle: "italic",
              fontSize: "2rem",
            }}
          >
            General overview of platform activity. Open a card for details.
          </Box>
        }
        actions={
          <>
            <PeriodSelect value={days} onChange={setDays} />
            <Button
              type="button"
              variant="contained"
              onClick={overview.reload}
              disabled={overview.loading}
            >
              {overview.loading ? "Loading…" : "Refresh"}
            </Button>
          </>
        }
      />

      {overview.loading && (
        <LinearProgress
          aria-label="Loading the dashboard summary"
          sx={{ mb: 2 }}
        />
      )}

      {overview.error && (
        <QueryError message={overview.error} onRetry={overview.reload} />
      )}

      {unavailable.length > 0 && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          Some figures could not be loaded: {unavailable.join(", ")}. The rest
          of the dashboard is up to date. Check the API logs for details.
        </Alert>
      )}

      <Box
        component="section"
        aria-label="Summary"
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(3, minmax(0, 1fr))",
          },
          gap: 2,
          mb: 3,
        }}
      >
        {summaryCards.map((card) => (
          <SummaryCard key={card.label} {...card} />
        ))}
      </Box>

      <Box sx={{ display: "grid", gap: 2 }}>
        <ChartPanel
          title="Website activity"
          description={`Events and visitors per day over the last ${days} days.`}
          empty={hasActivity ? null : "No activity in this period yet."}
          ariaLabel={`Line chart of events and visitors per day over the last ${days} days.`}
        >
          <TrendChart data={daily} series={ACTIVITY_SERIES} />
        </ChartPanel>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "minmax(0, 1fr)",
              md: "minmax(0, 2fr) minmax(0, 1fr)",
            },
            gap: 2,
          }}
        >
          <ChartPanel
            title="New this period"
            description="Feedback, bookings and leads that arrived each day."
            empty={hasNew ? null : "Nothing new in this period yet."}
            ariaLabel={`Line chart of new feedback, bookings and leads per day over the last ${days} days.`}
          >
            <TrendChart data={daily} series={NEW_SERIES} />
          </ChartPanel>

          <ChartPanel
            title="Feedback by status"
            description="Where all feedback stands today."
            empty={statusData.length > 0 ? null : "No feedback yet."}
            ariaLabel={`Donut chart of feedback by status: ${statusData
              .map((item) => `${item.name} ${item.value}`)
              .join(", ")}.`}
          >
            <PieChart>
              <Pie
                data={statusData}
                dataKey="value"
                nameKey="name"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={2}
                stroke={BRAND.black}
                strokeWidth={2}
              >
                {statusData.map((item) => (
                  <Cell
                    key={item.key}
                    fill={STATUS_FILL[item.key] ?? GRAY.mid}
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                labelStyle={{ color: BRAND.white }}
                itemStyle={{ color: BRAND.white }}
              />
              <Legend formatter={legendText} />
            </PieChart>
          </ChartPanel>
        </Box>
      </Box>
    </Box>
  );
}
