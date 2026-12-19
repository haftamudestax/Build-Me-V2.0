import { useCallback, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  LinearProgress,
  Paper,
  Typography,
} from "@mui/material";

import { useApiData } from "../../hooks/useApiData/useApiData";
import { BRAND } from "../../theme/dashboardTheme";
import {
  PageHeader,
  PeriodSelect,
  QueryError,
} from "../analytics/AnalyticsParts";
import { formatDateTime, formatNumber } from "../analytics/analyticsUtils";
import { featureLabel, initialsOf } from "./eventLabels";
import { fetchEventsSummary, type FeatureSummary } from "./eventsApi";
import { featureEventsPath } from "./eventPaths";

function FeatureCard({ item, days }: { item: FeatureSummary; days: number }) {
  const label = featureLabel(item.feature);

  return (
    <Card
      variant="outlined"
      sx={{
        height: "100%",
        borderTop: `4px solid ${BRAND.lightYellow}`,
        transition: "border-color 160ms ease, box-shadow 160ms ease",
        "&:hover": {
          borderTopColor: BRAND.darkYellow,
          boxShadow: "0 6px 18px rgba(0, 0, 0, 0.12)",
        },
      }}
    >
      <CardActionArea
        component={RouterLink}
        to={featureEventsPath(item.feature)}
        aria-label={`${label}: ${formatNumber(item.total)} events. View the events.`}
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
              fontWeight: 800,
            }}
          >
            {initialsOf(label)}
          </Box>

          <Box sx={{ minWidth: 0 }}>
            <Typography
              component="h2"
              variant="subtitle1"
              sx={{ fontWeight: 700 }}
            >
              {label}
            </Typography>

            <Typography
              component="p"
              sx={{ fontSize: "1.875rem", fontWeight: 800, lineHeight: 1.2 }}
            >
              {formatNumber(item.total)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              events in total
            </Typography>

            <Typography variant="body2" sx={{ mt: 0.75, fontWeight: 600 }}>
              {formatNumber(item.recent)} in the last {days} days
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {formatNumber(item.uniqueVisitors)} visitors
            </Typography>

            {item.lastEventAt && (
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: "block", mt: 0.5 }}
              >
                Last event: {formatDateTime(item.lastEventAt)}
              </Typography>
            )}
          </Box>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}

export function EventsPage() {
  const [days, setDays] = useState(30);

  const load = useCallback(
    (signal: AbortSignal) => fetchEventsSummary(days, signal),
    [days],
  );

  const summary = useApiData(load);
  const features = summary.data?.features ?? [];

  return (
    <Box component="main">
      <PageHeader
        title={
          <Box>
            <Typography
              component="h1"
              sx={{
                fontSize: {
                  xs: "1.25rem",
                  sm: "1.5rem",
                  md: "2rem",
                  lg: "3rem",
                },
                fontWeight: 700,
                color: "var(--color-slate-400)",
              }}
            >
              Events
            </Typography>
          </Box>
        }
        description={
          <Box>
            <Typography
              variant="body2"
              sx={{
                mt: 0.5,
                color: "var(--color-light-yellow)",
                fontWeight: 700,
                fontSize: {
                  xs: "0.85rem",
                  sm: "1rem",
                  md: "1.25rem",
                  lg: "1.5rem",
                },
              }}
            >
              What Visitors did on each part of the Build Me Website. Open a
              card to see its events.
            </Typography>
          </Box>
        }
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
        <LinearProgress aria-label="Loading events" sx={{ mb: 2 }} />
      )}

      {summary.error && (
        <QueryError message={summary.error} onRetry={summary.reload} />
      )}

      {features.length > 0 && (
        <Box
          component="section"
          aria-label="Events by feature"
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "minmax(0, 1fr)",
              sm: "repeat(2, minmax(0, 1fr))",
              lg: "repeat(3, minmax(0, 1fr))",
            },
            gap: 2,
          }}
        >
          {features.map((item) => (
            <FeatureCard key={item.feature} item={item} days={days} />
          ))}
        </Box>
      )}

      {summary.data && features.length === 0 && (
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Typography variant="body2" color="text.secondary">
            No events recorded yet. They appear here once visitors use the
            website.
          </Typography>
        </Paper>
      )}
    </Box>
  );
}
