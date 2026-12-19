import { useCallback, useState } from "react";
import {
  Alert,
  Box,
  Button,
  FormControl,
  InputLabel,
  LinearProgress,
  MenuItem,
  Select,
  TablePagination,
  Typography,
} from "@mui/material";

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
  formatDateTime,
  formatDay,
  formatLabel,
  formatNumber,
  formatPercent,
  shortId,
} from "./analyticsUtils";

const BASE = "/api/admin/analytics/cookie-consent";

interface Summary {
  totals: Record<string, number>;
  choices: Array<{ choice: string; visitors: number; share_pct: number }>;
  kpis: {
    decision_rate: number;
    analytics_opt_in_rate: number;
    push_opt_in_rate: number;
  };
}

interface Breakdown {
  banner_reasons: Record<string, number>;
  preferences_opened_from: Record<string, number>;
  push_permissions: Record<string, number>;
  policy_versions: Record<string, number>;
  daily: Array<{ day: string; banner_views: number; decisions: number }>;
}

interface EventRow {
  id: string | number;
  visitor_id: string;
  event_name: string;
  timestamp: string;
  metadata: Record<string, unknown> | null;
}

interface EventsResponse {
  items: EventRow[];
  total: number;
}

const CHOICE_LABELS: Record<string, string> = {
  accepted_all: "Accepted all",
  rejected_all: "Rejected all",
  custom: "Chose their own",
};

const REASON_LABELS: Record<string, string> = {
  first_visit: "First visit",
  expired: "Choice expired (12 months)",
  policy_updated: "Policy updated",
};

const PERMISSION_LABELS: Record<string, string> = {
  granted: "Allowed in the browser",
  denied: "Blocked in the browser",
  default: "Not asked yet",
  unsupported: "Not supported by the browser",
};

const EVENT_NAMES = [
  "cookie_consent.banner_shown",
  "cookie_consent.preferences_opened",
  "cookie_consent.accepted_all",
  "cookie_consent.rejected_all",
  "cookie_consent.preferences_saved",
  "cookie_consent.push_permission_changed",
  "cookie_consent.push_preference_changed",
  "cookie_consent.policy_viewed",
] as const;

function toRows(counts: Record<string, number>) {
  return Object.entries(counts)
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total);
}

function describeMetadata(metadata: Record<string, unknown> | null): string {
  const parts = [
    "source",
    "analytics",
    "enabled",
    "pushPermission",
    "reason",
    "policyVersion",
  ]
    .filter((key) => metadata?.[key] !== undefined && metadata?.[key] !== null)
    .map((key) => `${formatLabel(key)}: ${String(metadata?.[key])}`);

  return parts.length ? parts.join(" · ") : "—";
}

export function ConsentAnalyticsPage() {
  const [days, setDays] = useState(30);
  const [eventName, setEventName] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);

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

  const loadEvents = useCallback(
    (signal: AbortSignal) =>
      protectedApiGet<EventsResponse>(`${BASE}/events`, {
        query: {
          limit: rowsPerPage,
          offset: page * rowsPerPage,
          event_name: eventName || undefined,
        },
        signal,
      }),
    [eventName, page, rowsPerPage],
  );

  const summary = useApiData(loadSummary);
  const breakdown = useApiData(loadBreakdown);
  const events = useApiData(loadEvents);

  const loading = summary.loading || breakdown.loading || events.loading;
  const error = summary.error ?? breakdown.error ?? events.error;

  function reloadAll(): void {
    summary.reload();
    breakdown.reload();
    events.reload();
  }

  const totals = summary.data?.totals ?? {};
  const kpis = summary.data?.kpis;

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
              border: "1px solid rgba(255, 215, 0, 0.2)",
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
            Cookie Consent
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
            How visitors answer the cookie banner, and what they allow.
          </Box>
        }
        actions={
          <>
            <PeriodSelect value={days} onChange={setDays} />
            <Button
              type="button"
              variant="contained"
              onClick={reloadAll}
              disabled={loading}
            >
              {loading ? "Loading…" : "Refresh"}
            </Button>
          </>
        }
      />

      {loading && (
        <LinearProgress aria-label="Loading cookie consent" sx={{ mb: 2 }} />
      )}

      {error && <QueryError message={error} onRetry={reloadAll} />}
      <Alert
        severity="info"
        sx={{
          mb: 3,
          bgcolor: "var(--color-amber-600, #d97706)",
          color: "var(--color-stone-900, #1c1917)",
          border: "2px solid var(--color-amber-500, #f59e0b)",
          "& .MuiAlert-icon": {
            color: "var(--color-stone-900, #1c1917)",
          },
        }}
      >
        The analytics only count visitors who allowed analytics. The share who
        did is shown below as &ldquo;Allowed analytics&rdquo;, so a drop in
        other analytics figures after launch is expected.
      </Alert>
      <StatGrid>
        <StatCard
          label="Saw the banner"
          value={formatNumber(totals.banner_viewers)}
          hint={`${formatNumber(totals.banner_views)} times shown`}
        />
        <StatCard
          label="Made a choice"
          value={formatNumber(totals.decided)}
          hint={`${formatPercent(kpis?.decision_rate)} of those who saw it`}
        />
        <StatCard
          label="Allowed analytics"
          value={formatPercent(kpis?.analytics_opt_in_rate)}
          hint={`${formatNumber(totals.analytics_opt_in)} visitors`}
        />
        <StatCard
          label="Allowed push notifications"
          value={formatPercent(kpis?.push_opt_in_rate)}
          hint={`${formatNumber(totals.push_opt_in)} visitors`}
        />
      </StatGrid>

      <Section
        title="What they chose"
        description="Each visitor counts once, by their latest choice in this period."
      >
        <SimpleTable
          label="Cookie choices"
          rows={summary.data?.choices ?? []}
          getKey={(row) => row.choice}
          empty="Nobody has chosen yet in this period."
          columns={[
            {
              key: "choice",
              header: "Choice",
              render: (row) =>
                CHOICE_LABELS[row.choice] ?? formatLabel(row.choice),
            },
            {
              key: "visitors",
              header: "Visitors",
              align: "right",
              render: (row) => formatNumber(row.visitors),
            },
            {
              key: "share",
              header: "Share",
              align: "right",
              render: (row) => formatPercent(row.share_pct),
            },
          ]}
        />
      </Section>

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
          title="Browser notification permission"
          description="What the browser said when a visitor was asked."
        >
          <SimpleTable
            label="Notification permissions"
            rows={toRows(breakdown.data?.push_permissions ?? {})}
            getKey={(row) => row.name}
            empty="Nobody has been asked yet."
            columns={[
              {
                key: "permission",
                header: "Permission",
                render: (row) =>
                  PERMISSION_LABELS[row.name] ?? formatLabel(row.name),
              },
              {
                key: "total",
                header: "Times",
                align: "right",
                render: (row) => formatNumber(row.total),
              },
            ]}
          />
        </Section>

        <Section title="Why the banner showed">
          <SimpleTable
            label="Banner reasons"
            rows={toRows(breakdown.data?.banner_reasons ?? {})}
            getKey={(row) => row.name}
            empty="The banner has not been shown in this period."
            columns={[
              {
                key: "reason",
                header: "Reason",
                render: (row) =>
                  REASON_LABELS[row.name] ?? formatLabel(row.name),
              },
              {
                key: "total",
                header: "Times",
                align: "right",
                render: (row) => formatNumber(row.total),
              },
            ]}
          />
        </Section>

        <Section
          title="Where preferences were opened"
          description="Visitors who looked before choosing, or changed their mind later."
        >
          <SimpleTable
            label="Preferences opened from"
            rows={toRows(breakdown.data?.preferences_opened_from ?? {})}
            getKey={(row) => row.name}
            empty="Nobody has opened the preferences yet."
            columns={[
              {
                key: "source",
                header: "From",
                render: (row) => formatLabel(row.name),
              },
              {
                key: "total",
                header: "Times",
                align: "right",
                render: (row) => formatNumber(row.total),
              },
            ]}
          />
        </Section>

        <Section title="Policy versions">
          <SimpleTable
            label="Choices by policy version"
            rows={toRows(breakdown.data?.policy_versions ?? {})}
            getKey={(row) => row.name}
            empty="No choices yet."
            columns={[
              { key: "version", header: "Version", render: (row) => row.name },
              {
                key: "total",
                header: "Choices",
                align: "right",
                render: (row) => formatNumber(row.total),
              },
            ]}
          />
        </Section>
      </Box>

      <Section title="Day by day">
        <SimpleTable
          label="Daily consent activity"
          rows={breakdown.data?.daily ?? []}
          getKey={(row) => row.day}
          columns={[
            { key: "day", header: "Day", render: (row) => formatDay(row.day) },
            {
              key: "banner",
              header: "Banner shown",
              align: "right",
              render: (row) => formatNumber(row.banner_views),
            },
            {
              key: "decisions",
              header: "Choices made",
              align: "right",
              render: (row) => formatNumber(row.decisions),
            },
          ]}
        />
      </Section>

      <Section
        title="Events"
        description="The record of every choice, newest first."
      >
        <FormControl size="small" sx={{ minWidth: 260, mb: 2 }}>
          <InputLabel id="consent-event-label">Event</InputLabel>
          <Select
            labelId="consent-event-label"
            label="Event"
            value={eventName}
            onChange={(event) => {
              setEventName(event.target.value);
              setPage(0);
            }}
          >
            <MenuItem value="">All events</MenuItem>
            {EVENT_NAMES.map((name) => (
              <MenuItem key={name} value={name}>
                {formatLabel(name.replace("cookie_consent.", ""))}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <SimpleTable
          label="Cookie consent events"
          rows={events.data?.items ?? []}
          getKey={(row) => String(row.id)}
          empty="No events found for this filter."
          columns={[
            {
              key: "when",
              header: "When",
              render: (row) => (
                <Typography variant="body2" sx={{ whiteSpace: "nowrap" }}>
                  {formatDateTime(row.timestamp)}
                </Typography>
              ),
            },
            {
              key: "event",
              header: "Event",
              render: (row) =>
                formatLabel(row.event_name.replace("cookie_consent.", "")),
            },
            {
              key: "visitor",
              header: "Visitor",
              render: (row) => (
                <Typography
                  variant="body2"
                  sx={{ fontFamily: "monospace" }}
                  title={row.visitor_id}
                >
                  {shortId(row.visitor_id)}
                </Typography>
              ),
            },
            {
              key: "details",
              header: "Details",
              render: (row) => describeMetadata(row.metadata),
            },
          ]}
        />

        <TablePagination
          component="div"
          count={events.data?.total ?? 0}
          page={page}
          rowsPerPage={rowsPerPage}
          rowsPerPageOptions={[10, 25, 50, 100]}
          onPageChange={(_event, value) => setPage(value)}
          onRowsPerPageChange={(event) => {
            setRowsPerPage(Number(event.target.value));
            setPage(0);
          }}
        />
      </Section>
    </Box>
  );
}
