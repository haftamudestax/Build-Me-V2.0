import { useState, type ReactNode } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Link,
  Typography,
} from "@mui/material";

import CloseIcon from "@mui/icons-material/Close";

import { SURFACE } from "../../theme/dashboardTheme";
import { StatusChip } from "../feedback/StatusChip";
import { formatDateTime, formatLabel } from "../analytics/analyticsUtils";
import { formatValue, isEmpty, isStructured } from "../records/recordFields";
import type { LeadItem } from "./leadsApi";
import { SourceChip } from "./SourceChip";

interface LeadDetailsDialogProps {
  lead: LeadItem | null;
  onClose: () => void;
}

function Detail({
  label,
  wide,
  children,
}: {
  label: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <Box sx={{ minWidth: 0, gridColumn: wide ? "1 / -1" : "auto" }}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Box sx={{ mt: 0.25, overflowWrap: "anywhere" }}>{children}</Box>
    </Box>
  );
}

function plainText(lead: LeadItem): string {
  const lines = [
    `Name: ${lead.name ?? "—"}`,
    `Email: ${lead.email ?? "—"}`,
    `Source: ${lead.source}${lead.origin ? ` (${lead.origin})` : ""}`,
    `Status: ${lead.status ?? "—"}`,
    `Reference: ${lead.reference ?? "—"}`,
    `Received: ${lead.createdAt ?? "—"}`,
    ...(lead.context ? [`About: ${lead.context}`] : []),
    ...(lead.message ? ["", lead.message] : []),
  ];

  return lines.join("\n");
}

export function LeadDetailsDialog({ lead, onClose }: LeadDetailsDialogProps) {
  const [copied, setCopied] = useState<"done" | "failed" | null>(null);

  function handleClose(): void {
    setCopied(null);
    onClose();
  }

  async function handleCopy(): Promise<void> {
    if (!lead) return;

    try {
      await navigator.clipboard.writeText(plainText(lead));
      setCopied("done");
    } catch {
      setCopied("failed");
    }
  }

  const recordFields = lead
    ? Object.entries(lead.details).filter(([, value]) => !isEmpty(value))
    : [];

  return (
    <Dialog
      open={lead !== null}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
      scroll="paper"
      aria-labelledby="lead-details-title"
    >
      {lead && (
        <>
          <DialogTitle
            id="lead-details-title"
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
            }}
          >
            <Box
              component="span"
              sx={{ minWidth: 0, overflowWrap: "anywhere" }}
            >
              {lead.name ?? lead.email ?? "Lead details"}
            </Box>

            <IconButton
              aria-label="Close lead details"
              onClick={handleClose}
              edge="end"
              size="small"
            >
              <CloseIcon />
            </IconButton>
          </DialogTitle>

          <DialogContent dividers>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "minmax(0, 1fr)",
                  sm: "repeat(2, minmax(0, 1fr))",
                },
                gap: 2,
              }}
            >
              <Detail label="Source">
                <SourceChip source={lead.source} origin={lead.origin} />
              </Detail>

              <Detail label="Status">
                {lead.status ? (
                  <StatusChip status={lead.status} />
                ) : (
                  <Typography variant="body2">—</Typography>
                )}
              </Detail>

              <Detail label="Name">
                <Typography variant="body2">{lead.name ?? "—"}</Typography>
              </Detail>

              <Detail label="Email">
                {lead.email ? (
                  <Link href={`mailto:${lead.email}`} variant="body2">
                    {lead.email}
                  </Link>
                ) : (
                  <Typography variant="body2">—</Typography>
                )}
              </Detail>

              <Detail label="Received">
                <Typography variant="body2">
                  {lead.createdAt ? formatDateTime(lead.createdAt) : "—"}
                </Typography>
              </Detail>

              <Detail label="Reference">
                <Typography variant="body2" sx={{ fontFamily: "monospace" }}>
                  {lead.reference ?? "—"}
                </Typography>
              </Detail>

              {lead.context && (
                <Detail label="About" wide>
                  <Typography variant="body2">{lead.context}</Typography>
                </Detail>
              )}

              {lead.message && (
                <Detail label="Message" wide>
                  <Typography
                    variant="body2"
                    sx={{ whiteSpace: "pre-wrap", lineHeight: 1.7 }}
                  >
                    {lead.message}
                  </Typography>
                </Detail>
              )}
            </Box>

            {recordFields.length > 0 && (
              <>
                <Typography
                  component="h3"
                  variant="subtitle2"
                  sx={{ mt: 3, mb: 1.5, fontWeight: 700 }}
                >
                  Full record
                </Typography>

                <Box
                  component="dl"
                  sx={{
                    m: 0,
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "minmax(0, 1fr)",
                      sm: "repeat(2, minmax(0, 1fr))",
                    },
                    gap: 1.5,
                  }}
                >
                  {recordFields.map(([key, value]) => (
                    <Box
                      key={key}
                      sx={{
                        minWidth: 0,
                        gridColumn: isStructured(value) ? "1 / -1" : "auto",
                      }}
                    >
                      <Typography
                        component="dt"
                        variant="caption"
                        color="text.secondary"
                      >
                        {formatLabel(key)}
                      </Typography>

                      {isStructured(value) ? (
                        <Box
                          component="pre"
                          sx={{
                            m: 0,
                            mt: 0.25,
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
                          component="dd"
                          variant="body2"
                          sx={{ m: 0, mt: 0.25, overflowWrap: "anywhere" }}
                        >
                          {formatValue(value)}
                        </Typography>
                      )}
                    </Box>
                  ))}
                </Box>
              </>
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

            {lead.email && (
              <Button
                component="a"
                href={`mailto:${lead.email}`}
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
