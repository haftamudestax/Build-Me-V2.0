import { useMemo, useState } from "react";
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import CloseIcon from "@mui/icons-material/Close";

import { StatusChip } from "../feedback/StatusChip";
import { DetailSections } from "./RecordSections";
import { describeRecord, summaryToText } from "./recordPresentation";

interface RecordDetailsDialogProps {
  record: Record<string, unknown> | null;
  /** Every column, in database order. */
  columns: readonly string[];
  /** Fields tried in order for the pop-up's heading. */
  titleFields: readonly string[];
  /** "booking" or "lead" */
  noun: string;
  onClose: () => void;
}

export function RecordDetailsDialog({
  record,
  columns,
  titleFields,
  noun,
  onClose,
}: RecordDetailsDialogProps) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));
  const [copied, setCopied] = useState<"done" | "failed" | null>(null);

  const summary = useMemo(
    () =>
      record ? describeRecord(record, columns, { titleFields, noun }) : null,
    [record, columns, titleFields, noun],
  );

  function handleClose(): void {
    setCopied(null);
    onClose();
  }

  async function handleCopy(): Promise<void> {
    if (!summary) return;

    try {
      await navigator.clipboard.writeText(summaryToText(summary));
      setCopied("done");
    } catch {
      setCopied("failed");
    }
  }

  return (
    <Dialog
      open={record !== null}
      onClose={handleClose}
      fullWidth
      maxWidth="md"
      fullScreen={fullScreen}
      scroll="paper"
      aria-labelledby="record-details-title"
    >
      {record && summary && (
        <>
          <DialogTitle
            component="div"
            sx={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: 2,
              px: 3,
              py: 2.5,
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography
                id="record-details-title"
                component="h2"
                sx={{
                  color: "text.primary",
                  fontWeight: 800,
                  fontSize: "1.375rem",
                  lineHeight: 1.3,
                  overflowWrap: "anywhere",
                }}
              >
                {summary.title}
              </Typography>

              <Box
                sx={{
                  mt: 1,
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 1,
                }}
              >
                {summary.status && <StatusChip status={summary.status} />}

                {summary.service && (
                  <Chip
                    size="small"
                    variant="outlined"
                    label={summary.service}
                    sx={{
                      fontWeight: 700,
                      border: "2px solid",
                      borderColor: "text.primary",
                    }}
                  />
                )}

                {summary.receivedAt && (
                  <Typography variant="body2" color="text.secondary">
                    Received {summary.receivedAt}
                  </Typography>
                )}

                {summary.reference && (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ fontFamily: "monospace" }}
                  >
                    {summary.reference}
                  </Typography>
                )}
              </Box>
            </Box>

            <IconButton
              aria-label={`Close ${noun} details`}
              onClick={handleClose}
              edge="end"
            >
              <CloseIcon />
            </IconButton>
          </DialogTitle>

          <DialogContent dividers sx={{ px: 3, py: 2.5 }}>
            {summary.sections.length > 0 ? (
              <DetailSections sections={summary.sections} />
            ) : (
              <Typography variant="body2" color="text.secondary">
                This {noun} has no details to show.
              </Typography>
            )}
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2, gap: 1, flexWrap: "wrap" }}>
            <Typography
              role="status"
              variant="caption"
              color="text.secondary"
              sx={{ mr: "auto" }}
            >
              {copied === "done" && "Details copied."}
              {copied === "failed" && "Could not copy to the clipboard."}
            </Typography>

            <Button
              type="button"
              variant="outlined"
              onClick={() => void handleCopy()}
            >
              Copy details
            </Button>

            {summary.phone && (
              <Button
                component="a"
                href={`tel:${summary.phone.replace(/[^\d+]/g, "")}`}
                variant="outlined"
              >
                Call
              </Button>
            )}

            {summary.email && (
              <Button
                component="a"
                href={`mailto:${summary.email}`}
                variant="contained"
              >
                Reply by email
              </Button>
            )}
          </DialogActions>
        </>
      )}
    </Dialog>
  );
}
