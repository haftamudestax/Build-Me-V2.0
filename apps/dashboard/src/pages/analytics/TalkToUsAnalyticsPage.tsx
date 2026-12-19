import { useCallback, useState } from "react";
import {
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

const BASE = "/api/admin/analytics/talk-to-us";

interface FunnelStage {
  stage: string;
  visitors: number;
  from_previous_pct: number | null;
  from_first_pct: number;
}

interface ChannelRow {
  channel: string;
  visitors: number;
  share_of_contacts_pct: number;
}

interface Summary {
  totals: Record<string, number>;
  funnel: FunnelStage[];
  channels: ChannelRow[];
  kpis: {
    contact_rate: number;
    message_success_rate: number;
    validation_failure_rate: number;
  };
}

interface Breakdown {
  failure_reasons: Record<string, number>;
  invalid_fields: Record<string, number>;
  daily: Array<{
    day: string;
    views: number;
    contacts: number;
    messages_sent: number;
  }>;
}

interface EventRow {
  id: string | number;
  visitor_id: string;
  event_name: string;
  event_type: string;
  timestamp: string;
  metadata: Record<string, unknown> | null;
}

interface EventsResponse {
  items: EventRow[];
  limit: number;
  offset: number;
  total: number;
}

const STAGE_LABELS: Record<string, string> = {
  viewed: "Saw the section",
  contacted: "Got in touch",
};

const CHANNEL_LABELS: Record<string, string> = {
  whatsapp: "WhatsApp",
  call: "Call",
  message: "Message",
};

const EVENT_NAMES = [
  "talk_to_us.viewed",
  "talk_to_us.opened",
  "talk_to_us.closed",
  "talk_to_us.whatsapp_clicked",
  "talk_to_us.call_clicked",
  "talk_to_us.message_selected",
  "talk_to_us.step_completed",
  "talk_to_us.validation_failed",
  "talk_to_us.message_sent",
  "talk_to_us.message_failed",
  "talk_to_us.message_blocked",
] as const;

const DETAIL_KEYS = [
  "lastView",
  "completedStep",
  "nextStep",
  "fields",
  "reason",
  "messageLength",
] as const;

function describeMetadata(metadata: Record<string, unknown> | null): string {
  if (!metadata) return "—";

  const parts = DETAIL_KEYS.flatMap((key) => {
    const value = metadata[key];

    if (value === undefined || value === null) return [];

    const text = Array.isArray(value) ? value.join(", ") : String(value);

    return [`${formatLabel(key)}: ${text}`];
  });

  return parts.length ? parts.join(" · ") : "—";
}

function toRows(counts: Record<string, number>) {
  return Object.entries(counts)
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total);
}

export function TalkToUsAnalyticsPage() {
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
        title="Talk To Us Analytics"
        description="How visitors reach you: views, clicks, messages sent and where they get stuck."
        actions={
          <>
            <PeriodSelect
              value={days}
              onChange={(value) => {
                setDays(value);
              }}
            />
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
        <LinearProgress aria-label="Loading analytics" sx={{ mb: 2 }} />
      )}

      {error && <QueryError message={error} onRetry={reloadAll} />}

      <StatGrid>
        <StatCard
          label="Visitors who saw it"
          value={formatNumber(totals.unique_viewers)}
          hint={`${formatNumber(totals.views)} section views`}
        />
        <StatCard
          label="Visitors who got in touch"
          value={formatNumber(totals.unique_contacters)}
          hint="WhatsApp, call or message"
        />
        <StatCard
          label="Contact rate"
          value={formatPercent(kpis?.contact_rate)}
          hint="Got in touch, of those who saw it"
        />
        <StatCard
          label="Messages sent"
          value={formatNumber(totals.messages_sent)}
          hint={`${formatNumber(totals.message_failures)} failed`}
        />
        <StatCard
          label="Message success rate"
          value={formatPercent(kpis?.message_success_rate)}
          hint="Delivered, of those that passed the form"
        />
        <StatCard
          label="Form errors"
          value={formatNumber(totals.validation_failures)}
          hint={`${formatPercent(kpis?.validation_failure_rate)} of send attempts`}
        />
        <StatCard
          label="WhatsApp clicks"
          value={formatNumber(totals.whatsapp_clicks)}
        />
        <StatCard
          label="Call clicks"
          value={formatNumber(totals.call_clicks)}
          hint={`${formatNumber(totals.messages_blocked)} spam messages blocked`}
        />
      </StatGrid>

      <Section
        title="Funnel"
        description="From seeing the section to getting in touch."
      >
        <SimpleTable
          label="Talk To Us funnel"
          rows={summary.data?.funnel ?? []}
          getKey={(row) => row.stage}
          columns={[
            {
              key: "stage",
              header: "Stage",
              render: (row) =>
                STAGE_LABELS[row.stage] ?? formatLabel(row.stage),
            },
            {
              key: "visitors",
              header: "Visitors",
              align: "right",
              render: (row) => formatNumber(row.visitors),
            },
            {
              key: "previous",
              header: "From previous step",
              align: "right",
              render: (row) => formatPercent(row.from_previous_pct),
            },
            {
              key: "first",
              header: "From first step",
              align: "right",
              render: (row) => formatPercent(row.from_first_pct),
            },
          ]}
        />
      </Section>

      <Section
        title="Channels"
        description="Which way visitors choose to reach you. A visitor who uses two ways counts in both."
      >
        <SimpleTable
          label="Contact channels"
          rows={summary.data?.channels ?? []}
          getKey={(row) => row.channel}
          columns={[
            {
              key: "channel",
              header: "Channel",
              render: (row) =>
                CHANNEL_LABELS[row.channel] ?? formatLabel(row.channel),
            },
            {
              key: "visitors",
              header: "Visitors",
              align: "right",
              render: (row) => formatNumber(row.visitors),
            },
            {
              key: "share",
              header: "Share of everyone who got in touch",
              align: "right",
              render: (row) => formatPercent(row.share_of_contacts_pct),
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
          title="Why sending failed"
          description="Reasons a message did not go through."
        >
          <SimpleTable
            label="Failure reasons"
            rows={toRows(breakdown.data?.failure_reasons ?? {})}
            getKey={(row) => row.name}
            empty="No failed messages. Good news."
            columns={[
              {
                key: "reason",
                header: "Reason",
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

        <Section
          title="Form fields that trip people up"
          description="Fields that failed validation."
        >
          <SimpleTable
            label="Invalid fields"
            rows={toRows(breakdown.data?.invalid_fields ?? {})}
            getKey={(row) => row.name}
            empty="No form errors in this period."
            columns={[
              {
                key: "field",
                header: "Field",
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
      </Box>

      <Section title="Day by day">
        <SimpleTable
          label="Daily trend"
          rows={breakdown.data?.daily ?? []}
          getKey={(row) => row.day}
          columns={[
            { key: "day", header: "Day", render: (row) => formatDay(row.day) },
            {
              key: "views",
              header: "Section views",
              align: "right",
              render: (row) => formatNumber(row.views),
            },
            {
              key: "contacts",
              header: "Contacts",
              align: "right",
              render: (row) => formatNumber(row.contacts),
            },
            {
              key: "sent",
              header: "Messages sent",
              align: "right",
              render: (row) => formatNumber(row.messages_sent),
            },
          ]}
        />
      </Section>

      <Section title="Events" description="Every action, newest first.">
        <FormControl size="small" sx={{ minWidth: 260, mb: 2 }}>
          <InputLabel id="event-filter-label">Event</InputLabel>
          <Select
            labelId="event-filter-label"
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
                {formatLabel(name.replace("talk_to_us.", ""))}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <SimpleTable
          label="Talk To Us events"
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
                formatLabel(row.event_name.replace("talk_to_us.", "")),
            },
            {
              key: "type",
              header: "Type",
              render: (row) => formatLabel(row.event_type),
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
