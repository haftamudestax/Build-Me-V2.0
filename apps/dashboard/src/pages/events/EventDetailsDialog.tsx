import { useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Typography,
} from "@mui/material";

import CloseIcon from "@mui/icons-material/Close";

import { SURFACE } from "../../theme/dashboardTheme";
import { formatDateTime } from "../analytics/analyticsUtils";
import { eventLabel, eventTypeLabel, featureLabel } from "./eventLabels";
import type { EventRecord } from "./eventsApi";

interface Field {
  label: string;
  value: string;
  mono?: boolean;
}

function textOf(value: unknown): string {
  return typeof value === "string" && value ? value : "";
}

function fieldsOf(event: EventRecord): Field[] {
  const fields: Field[] = [
    { label: "Time", value: formatDateTime(event.timestamp) },
    { label: "Event", value: eventLabel(event.eventName) },
    { label: "Event name", value: event.eventName, mono: true },
    { label: "Type", value: eventTypeLabel(event.eventType) },
    { label: "Feature", value: featureLabel(event.feature) },
    { label: "Journey", value: event.journey ?? "" },
    { label: "Page", value: textOf(event.metadata?.source_route) },
    { label: "Went on to", value: textOf(event.metadata?.destination_route) },
    { label: "Visitor ID", value: event.visitorId, mono: true },
    { label: "Session ID", value: event.sessionId ?? "", mono: true },
    { label: "Event ID", value: String(event.id), mono: true },
  ];

  return fields.filter((field) => field.value !== "");
}

export function EventDetailsDialog({
  event,
  onClose,
}: {
  event: EventRecord | null;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState<"done" | "failed" | null>(null);

  function handleClose(): void {
    setCopied(null);
    onClose();
  }

  async function handleCopy(): Promise<void> {
    if (!event) return;

    try {
      await navigator.clipboard.writeText(JSON.stringify(event, null, 2));
      setCopied("done");
    } catch {
      setCopied("failed");
    }
  }

  return (
    <Dialog
      open={event !== null}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
      scroll="paper"
      aria-labelledby="event-details-title"
    >
      {event && (
        <>
          <DialogTitle
            id="event-details-title"
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
            }}
          >
            {eventLabel(event.eventName)}

            <IconButton
              aria-label="Close event details"
              onClick={handleClose}
              edge="end"
              size="small"
            >
              <CloseIcon />
            </IconButton>
          </DialogTitle>

          <DialogContent dividers>
            <Box
              component="dl"
              sx={{
                m: 0,
                display: "grid",
                gridTemplateColumns: {
                  xs: "minmax(0, 1fr)",
                  sm: "repeat(2, minmax(0, 1fr))",
                },
                gap: 2,
              }}
            >
              {fieldsOf(event).map((field) => (
                <Box key={field.label} sx={{ minWidth: 0 }}>
                  <Typography
                    component="dt"
                    variant="caption"
                    color="text.secondary"
                  >
                    {field.label}
                  </Typography>
                  <Typography
                    component="dd"
                    variant="body2"
                    sx={{
                      m: 0,
                      mt: 0.25,
                      overflowWrap: "anywhere",
                      fontFamily: field.mono ? "monospace" : undefined,
                    }}
                  >
                    {field.value}
                  </Typography>
                </Box>
              ))}
            </Box>

            <Typography
              component="h3"
              variant="subtitle2"
              sx={{ mt: 3, mb: 1, fontWeight: 700 }}
            >
              Details
            </Typography>

            {event.metadata && Object.keys(event.metadata).length > 0 ? (
              <Box
                component="pre"
                sx={{
                  m: 0,
                  p: 1.5,
                  bgcolor: SURFACE.tint,
                  border: `1px solid ${SURFACE.border}`,
                  borderRadius: 1,
                  fontFamily: "monospace",
                  fontSize: "0.8125rem",
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                }}
              >
                {JSON.stringify(event.metadata, null, 2)}
              </Box>
            ) : (
              <Typography variant="body2" color="text.secondary">
                This event carried no extra details.
              </Typography>
            )}
          </DialogContent>

          <DialogActions sx={{ px: 3, py: 2 }}>
            <Typography
              role="status"
              variant="caption"
              color="text.secondary"
              sx={{ mr: "auto" }}
            >
              {copied === "done" && "Event copied."}
              {copied === "failed" && "Could not copy to the clipboard."}
            </Typography>

            <Button
              type="button"
              variant="outlined"
              onClick={() => void handleCopy()}
            >
              Copy event
            </Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
}
