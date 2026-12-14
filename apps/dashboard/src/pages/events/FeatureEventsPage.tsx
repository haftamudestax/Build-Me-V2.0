import { useCallback, useState } from "react";
import { Link as RouterLink, Navigate, useParams } from "react-router-dom";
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

import ArrowBackIcon from "@mui/icons-material/ArrowBack";

import { useApiData } from "../../hooks/useApiData/useApiData";
import {
  PageHeader,
  QueryError,
  SimpleTable,
} from "../analytics/AnalyticsParts";
import {
  formatDateTime,
  formatNumber,
  shortId,
} from "../analytics/analyticsUtils";
import { EventDetailsDialog } from "./EventDetailsDialog";
import {
  describeMetadata,
  eventLabel,
  eventTypeLabel,
  featureLabel,
  pageOf,
} from "./eventLabels";
import { fetchFeatureEvents, type EventRecord } from "./eventsApi";
import { EVENTS_PATH } from "./eventPaths";

interface NumberedEvent {
  serial: number;
  event: EventRecord;
}

const PERIOD_OPTIONS = [7, 30, 90, 180, 365] as const;

function FeatureEvents({ feature }: { feature: string }) {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [eventName, setEventName] = useState("");
  const [eventType, setEventType] = useState("");
  const [days, setDays] = useState("");
  const [selected, setSelected] = useState<EventRecord | null>(null);

  const load = useCallback(
    (signal: AbortSignal) =>
      fetchFeatureEvents(
        feature,
        {
          limit: rowsPerPage,
          offset: page * rowsPerPage,
          eventName,
          eventType,
          days,
        },
        signal,
      ),
    [days, eventName, eventType, feature, page, rowsPerPage],
  );

  const events = useApiData(load);
  const data = events.data;
  const label = featureLabel(feature);

  const rows: NumberedEvent[] = (data?.items ?? []).map((event, index) => ({
    serial: page * rowsPerPage + index + 1,
    event,
  }));

  const filtering = Boolean(eventName || eventType || days);

  function resetPage(): void {
    setPage(0);
  }

  return (
    <Box component="main">
      <Button
        component={RouterLink}
        to={EVENTS_PATH}
        startIcon={<ArrowBackIcon />}
        sx={{ mb: 1 }}
      >
        All events
      </Button>

      <PageHeader
        title={`${label} events`}
        description={
          data
            ? `${formatNumber(data.total)} ${data.total === 1 ? "event" : "events"}${filtering ? " match these filters" : " recorded"}, newest first.`
            : "Newest first."
        }
        actions={
          <Button
            type="button"
            variant="contained"
            onClick={events.reload}
            disabled={events.loading}
          >
            {events.loading ? "Loading…" : "Refresh"}
          </Button>
        }
      />

      {events.loading && (
        <LinearProgress aria-label={`Loading ${label} events`} sx={{ mb: 2 }} />
      )}

      {events.error && (
        <QueryError message={events.error} onRetry={events.reload} />
      )}

      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, mb: 2 }}>
        <FormControl size="small" sx={{ minWidth: 240 }}>
          <InputLabel id="event-name-label">Event</InputLabel>
          <Select
            labelId="event-name-label"
            label="Event"
            value={eventName}
            onChange={(event) => {
              setEventName(event.target.value);
              resetPage();
            }}
          >
            <MenuItem value="">All events</MenuItem>
            {(data?.eventNames ?? []).map((item) => (
              <MenuItem key={item.name} value={item.name}>
                {eventLabel(item.name)} ({formatNumber(item.total)})
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel id="event-type-label">Type</InputLabel>
          <Select
            labelId="event-type-label"
            label="Type"
            value={eventType}
            onChange={(event) => {
              setEventType(event.target.value);
              resetPage();
            }}
          >
            <MenuItem value="">All types</MenuItem>
            {(data?.eventTypes ?? []).map((value) => (
              <MenuItem key={value} value={value}>
                {eventTypeLabel(value)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 170 }}>
          <InputLabel id="event-period-label">Period</InputLabel>
          <Select
            labelId="event-period-label"
            label="Period"
            value={days}
            onChange={(event) => {
              setDays(event.target.value);
              resetPage();
            }}
          >
            <MenuItem value="">All time</MenuItem>
            {PERIOD_OPTIONS.map((value) => (
              <MenuItem key={value} value={String(value)}>
                Last {value} days
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      <SimpleTable
        label={`${label} events`}
        rows={rows}
        getKey={(row) => String(row.event.id)}
        empty={
          filtering
            ? "No events match these filters."
            : `No ${label} events recorded yet.`
        }
        columns={[
          {
            key: "serial",
            header: "#",
            align: "right",
            render: (row) => row.serial,
          },
          {
            key: "time",
            header: "Time",
            render: (row) => (
              <Typography variant="body2" sx={{ whiteSpace: "nowrap" }}>
                {formatDateTime(row.event.timestamp)}
              </Typography>
            ),
          },
          {
            key: "event",
            header: "Event",
            render: (row) => (
              <span title={row.event.eventName}>
                {eventLabel(row.event.eventName)}
              </span>
            ),
          },
          {
            key: "type",
            header: "Type",
            render: (row) => eventTypeLabel(row.event.eventType),
          },
          {
            key: "visitor",
            header: "Visitor",
            render: (row) => (
              <Typography
                variant="body2"
                sx={{ fontFamily: "monospace" }}
                title={row.event.visitorId}
              >
                {shortId(row.event.visitorId)}
              </Typography>
            ),
          },
          {
            key: "page",
            header: "Page",
            render: (row) => pageOf(row.event.metadata) ?? "—",
          },
          {
            key: "details",
            header: "Details",
            render: (row) => (
              <Typography
                variant="body2"
                sx={{ maxWidth: 360, overflowWrap: "anywhere" }}
              >
                {describeMetadata(row.event.metadata)}
              </Typography>
            ),
          },
          {
            key: "actions",
            header: "Actions",
            render: (row) => (
              <Button
                type="button"
                size="small"
                onClick={() => setSelected(row.event)}
                aria-label={`View event ${row.serial}`}
              >
                View
              </Button>
            ),
          },
        ]}
      />

      <TablePagination
        component="div"
        count={data?.total ?? 0}
        page={page}
        rowsPerPage={rowsPerPage}
        rowsPerPageOptions={[10, 25, 50, 100]}
        onPageChange={(_event, value) => setPage(value)}
        onRowsPerPageChange={(event) => {
          setRowsPerPage(Number(event.target.value));
          resetPage();
        }}
      />

      <EventDetailsDialog event={selected} onClose={() => setSelected(null)} />
    </Box>
  );
}

export function FeatureEventsPage() {
  const { feature } = useParams<{ feature: string }>();

  if (!feature) {
    return <Navigate to={EVENTS_PATH} replace />;
  }

  // `key` starts the filters afresh when the visitor opens a different card.
  return <FeatureEvents key={feature} feature={feature} />;
}
