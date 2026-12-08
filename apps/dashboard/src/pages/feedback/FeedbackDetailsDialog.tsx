import { useState, type ReactNode } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Link,
  Menu,
  MenuItem,
  Rating,
  Typography,
} from "@mui/material";

import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import MoreVertIcon from "@mui/icons-material/MoreVert";

import { formatDateTime, formatLabel } from "../analytics/analyticsUtils";
import {
  npsGroup,
  statusColor,
  typeLabel,
  type AdminFeedback,
  type FeedbackStatus,
} from "./feedbackTypes";

interface FeedbackDetailsDialogProps {
  feedback: AdminFeedback | null;
  onClose: () => void;
  onStatusChange: (status: FeedbackStatus) => Promise<void>;
  onDelete: () => void;
}

interface DetailProps {
  label: string;
  children: ReactNode;
}

function Detail({ label, children }: DetailProps) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Box sx={{ mt: 0.25, overflowWrap: "anywhere" }}>{children}</Box>
    </Box>
  );
}

export function FeedbackDetailsDialog({
  feedback,
  onClose,
  onStatusChange,
  onDelete,
}: FeedbackDetailsDialogProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [copied, setCopied] = useState(false);

  async function changeStatus(status: FeedbackStatus): Promise<void> {
    setMenuAnchor(null);
    setBusy(true);
    setError(null);

    try {
      await onStatusChange(status);
    } catch (caught: unknown) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not update this feedback.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function copyComments(): Promise<void> {
    setMenuAnchor(null);

    try {
      await navigator.clipboard.writeText(feedback?.comments ?? "");
      setCopied(true);
    } catch {
      setError("Could not copy to the clipboard.");
    }
  }

  function handleClose(): void {
    if (busy) return;

    setError(null);
    setCopied(false);
    setMenuAnchor(null);
    onClose();
  }

  const status = feedback?.status;
  const email = feedback?.email;

  return (
    <Dialog
      open={feedback !== null}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="feedback-details-title"
      scroll="paper"
    >
      {feedback && (
        <>
          <DialogTitle
            id="feedback-details-title"
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
            }}
          >
            Feedback details
            <IconButton
              aria-label="Close feedback details"
              onClick={handleClose}
              edge="end"
              size="small"
              disabled={busy}
            >
              <CloseIcon />
            </IconButton>
          </DialogTitle>

          <DialogContent dividers>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
              {error && (
                <Alert severity="error" onClose={() => setError(null)}>
                  {error}
                </Alert>
              )}

              {copied && (
                <Alert severity="success" onClose={() => setCopied(false)}>
                  Comments copied.
                </Alert>
              )}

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
                <Detail label="Status">
                  <Chip
                    size="small"
                    label={formatLabel(feedback.status)}
                    color={statusColor(feedback.status)}
                    variant="outlined"
                  />
                </Detail>

                <Detail label="Type">
                  <Typography variant="body2">
                    {typeLabel(feedback.type)}
                  </Typography>
                </Detail>

                <Detail label="Name">
                  <Typography variant="body2">
                    {feedback.name ?? "—"}
                  </Typography>
                </Detail>

                <Detail label="Email">
                  {email ? (
                    <Link href={`mailto:${email}`} variant="body2">
                      {email}
                    </Link>
                  ) : (
                    <Typography variant="body2">—</Typography>
                  )}
                </Detail>

                <Detail label="Category">
                  <Typography variant="body2">
                    {feedback.category ? formatLabel(feedback.category) : "—"}
                  </Typography>
                </Detail>

                <Detail label="Rating">
                  {feedback.type === "rating" && feedback.rating !== null ? (
                    <Rating
                      value={feedback.rating}
                      readOnly
                      size="small"
                      aria-label={`${feedback.rating} out of 5`}
                    />
                  ) : feedback.type === "nps" && feedback.npsScore !== null ? (
                    <Typography variant="body2">
                      {feedback.npsScore} / 10 ({npsGroup(feedback.npsScore)})
                    </Typography>
                  ) : (
                    <Typography variant="body2">—</Typography>
                  )}
                </Detail>

                <Detail label="Received">
                  <Typography variant="body2">
                    {formatDateTime(feedback.createdAt)}
                  </Typography>
                </Detail>

                <Detail label="Last updated">
                  <Typography variant="body2">
                    {formatDateTime(feedback.updatedAt)}
                  </Typography>
                </Detail>
              </Box>

              <Divider />

              <Detail label="Comments">
                <Typography
                  variant="body2"
                  sx={{ whiteSpace: "pre-wrap", lineHeight: 1.7 }}
                >
                  {feedback.comments ?? "No comments were left."}
                </Typography>
              </Detail>

              <Detail label="Reference">
                <Typography variant="caption" sx={{ fontFamily: "monospace" }}>
                  {feedback.id}
                </Typography>
              </Detail>
            </Box>
          </DialogContent>

          <DialogActions
            sx={{
              px: 3,
              py: 2,
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: 1,
            }}
          >
            <Button
              type="button"
              color="inherit"
              endIcon={<MoreVertIcon />}
              onClick={(event) => setMenuAnchor(event.currentTarget)}
              disabled={busy}
              aria-haspopup="menu"
              aria-expanded={menuAnchor !== null}
              sx={{ textTransform: "none", fontWeight: 600 }}
            >
              More options
            </Button>

            <Menu
              anchorEl={menuAnchor}
              open={menuAnchor !== null}
              onClose={() => setMenuAnchor(null)}
            >
              <MenuItem
                disabled={status === "reviewed"}
                onClick={() => void changeStatus("reviewed")}
              >
                Mark as reviewed
              </MenuItem>
              <MenuItem
                disabled={status === "resolved"}
                onClick={() => void changeStatus("resolved")}
              >
                Mark as resolved
              </MenuItem>
              <MenuItem
                disabled={status === "submitted"}
                onClick={() => void changeStatus("submitted")}
              >
                Reopen (back to submitted)
              </MenuItem>

              <Divider />

              <MenuItem
                component="a"
                href={email ? `mailto:${email}` : undefined}
                disabled={!email}
                onClick={() => setMenuAnchor(null)}
              >
                Reply by email
              </MenuItem>
              <MenuItem
                disabled={!feedback.comments}
                onClick={() => void copyComments()}
              >
                Copy comments
              </MenuItem>

              <Divider />

              <MenuItem
                onClick={() => {
                  setMenuAnchor(null);
                  onDelete();
                }}
                sx={{ color: "error.main" }}
              >
                Delete feedback
              </MenuItem>
            </Menu>

            <Box sx={{ display: "flex", gap: 1.5 }}>
              <Button
                type="button"
                variant="outlined"
                color="error"
                startIcon={<CloseIcon />}
                onClick={() => void changeStatus("rejected")}
                disabled={busy || status === "rejected"}
                sx={{ textTransform: "none", fontWeight: 700 }}
              >
                {status === "rejected" ? "Rejected" : "Reject"}
              </Button>

              <Button
                type="button"
                variant="contained"
                color="success"
                startIcon={<CheckIcon />}
                onClick={() => void changeStatus("approved")}
                disabled={busy || status === "approved"}
                sx={{ textTransform: "none", fontWeight: 700 }}
              >
                {status === "approved" ? "Approved" : "Approve"}
              </Button>
            </Box>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
}
