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
import { formatLabel } from "../analytics/analyticsUtils";
import {
  emailOf,
  firstValue,
  formatValue,
  isEmpty,
  isStructured,
} from "./recordFields";

interface RecordDetailsDialogProps {
  record: Record<string, unknown> | null;
  /** Every column, in database order. */
  columns: readonly string[];
  /** Fields tried in order for the pop-up's heading. */
  titleFields: readonly string[];
  /** "booking" or "lead". */
  noun: string;
  onClose: () => void;
}

const LONG_TEXT_LENGTH = 70;

function isWide(value: unknown): boolean {
  return (
    isStructured(value) ||
    (typeof value === "string" &&
      (value.length > LONG_TEXT_LENGTH || value.includes("\n")))
  );
}

function plainText(
  columns: readonly string[],
  record: Record<string, unknown>,
): string {
  return columns
    .filter((column) => !isEmpty(record[column]))
    .map((column) => {
      const value = record[column];
      const text = isStructured(value)
        ? JSON.stringify(value, null, 2)
        : formatValue(value);

      return `${formatLabel(column)}: ${text}`;
    })
    .join("\n");
}

export function RecordDetailsDialog({
  record,
  columns,
  titleFields,
  noun,
  onClose,
}: RecordDetailsDialogProps) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  function handleClose(): void {
    setCopied(false);
    setCopyFailed(false);
    onClose();
  }

  async function handleCopy(): Promise<void> {
    if (!record) return;

    try {
      await navigator.clipboard.writeText(plainText(columns, record));
      setCopied(true);
      setCopyFailed(false);
    } catch {
      setCopied(false);
      setCopyFailed(true);
    }
  }

  const email = record ? emailOf(record) : null;
  const heading = record ? firstValue(record, titleFields) : undefined;
  const title = isEmpty(heading)
    ? `${noun.charAt(0).toUpperCase()}${noun.slice(1)} details`
    : formatValue(heading);

  const fields = record
    ? columns.filter((column) => !isEmpty(record[column]))
    : [];

  return (
    <Dialog
      open={record !== null}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
      scroll="paper"
      aria-labelledby="record-details-title"
    >
      {record && (
        <>
          <DialogTitle
            id="record-details-title"
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
            }}
          >
            <Box
              component="span"
              sx={{
                minWidth: 0,
                overflowWrap: "anywhere",
                color: "red",
              }}
            >
              {title}
            </Box>

            <IconButton
              aria-label={`Close ${noun} details`}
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
              {fields.map((column) => {
                const value = record[column];

                return (
                  <Box
                    key={column}
                    sx={{
                      minWidth: 0,
                      gridColumn: isWide(value) ? "1 / -1" : "auto",
                    }}
                  >
                    <Typography
                      component="dt"
                      variant="caption"
                      color="text.secondary"
                    >
                      {formatLabel(column)}
                    </Typography>

                    <Box component="dd" sx={{ m: 0, mt: 0.25 }}>
                      {isStructured(value) ? (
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
                          {JSON.stringify(value, null, 2)}
                        </Box>
                      ) : (
                        <Typography
                          variant="body2"
                          sx={{
                            whiteSpace: "pre-wrap",
                            overflowWrap: "anywhere",
                            lineHeight: 1.7,
                          }}
                        >
                          {formatValue(value)}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                );
              })}
            </Box>

            {fields.length === 0 && (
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
              {copied && "Details copied."}
              {copyFailed && "Could not copy to the clipboard."}
            </Typography>

            <Button
              type="button"
              variant="outlined"
              color="primary"
              onClick={() => void handleCopy()}
            >
              Copy details
            </Button>

            {email && (
              <Button
                component="a"
                href={`mailto:${email}`}
                variant="contained"
                color="primary"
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
