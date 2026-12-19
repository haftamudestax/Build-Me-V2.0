import { useCallback, useState, type FormEvent } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  InputLabel,
  LinearProgress,
  MenuItem,
  Select,
  Snackbar,
  TablePagination,
  TextField,
  Typography,
} from "@mui/material";

import { useApiData } from "../../hooks/useApiData/useApiData";
import {
  PageHeader,
  QueryError,
  SimpleTable,
} from "../analytics/AnalyticsParts";
import { formatDateTime, formatLabel } from "../analytics/analyticsUtils";
import { FeedbackDetailsDialog } from "./FeedbackDetailsDialog";
import {
  fetchFeedbackList,
  removeFeedback,
  setFeedbackStatus,
} from "./feedbackApi";
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_STATUSES,
  FEEDBACK_TYPES,
  scoreLabel,
  typeLabel,
  type AdminFeedback,
  type FeedbackStatus,
} from "./feedbackTypes";
import { StatusChip } from "./StatusChip";

interface NumberedFeedback extends AdminFeedback {
  serial: number;
}

interface Notice {
  severity: "success" | "error";
  message: string;
}

export function FeedbackPage() {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [category, setCategory] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [selected, setSelected] = useState<AdminFeedback | null>(null);
  const [toDelete, setToDelete] = useState<AdminFeedback | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const loadList = useCallback(
    (signal: AbortSignal) =>
      fetchFeedbackList(
        {
          limit: rowsPerPage,
          offset: page * rowsPerPage,
          type,
          status,
          category,
          search,
        },
        signal,
      ),
    [category, page, rowsPerPage, search, status, type],
  );

  const list = useApiData(loadList);

  const rows: NumberedFeedback[] = (list.data?.items ?? []).map(
    (item, index) => ({ ...item, serial: page * rowsPerPage + index + 1 }),
  );

  function resetPage(): void {
    setPage(0);
  }

  function handleSearch(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    const value = searchInput.trim();

    // The API needs at least two characters.
    setSearch(value.length >= 2 ? value : "");
    resetPage();
  }

  async function handleStatusChange(next: FeedbackStatus): Promise<void> {
    if (!selected) return;

    const updated = await setFeedbackStatus(selected.id, next);

    setSelected(updated);
    setNotice({
      severity: "success",
      message: `Feedback marked as ${formatLabel(next).toLowerCase()}.`,
    });
    list.reload();
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!toDelete) return;

    setDeleting(true);

    try {
      await removeFeedback(toDelete.id);

      if (selected?.id === toDelete.id) setSelected(null);

      setToDelete(null);
      setNotice({ severity: "success", message: "Feedback deleted." });

      // Deleting the last row of a page moves back one page.
      if (rows.length === 1 && page > 0) setPage(page - 1);
      else list.reload();
    } catch (caught: unknown) {
      setNotice({
        severity: "error",
        message:
          caught instanceof Error
            ? caught.message
            : "Could not delete feedback.",
      });
    } finally {
      setDeleting(false);
    }
  }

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
            Feedbacks
          </Box>
        }
        description={
          <Box
            component="span"
            sx={{
              color: "var(--color-dark-yellow)",
              fontStyle: "italic",
              fontSize: "1rem",
            }}
          >
            All feedbacks from customers. Open a row to approve, reject or
            manage it.
          </Box>
        }
        actions={
          <>
            <Button
              component={RouterLink}
              to="/dashboard/analytics/feedback"
              variant="outlined"
              sx={{ textTransform: "none", fontWeight: 600 }}
            >
              View feedback analytics
            </Button>
            <Button
              type="button"
              variant="contained"
              onClick={list.reload}
              disabled={list.loading}
              sx={{ textTransform: "none", fontWeight: 600 }}
            >
              {list.loading ? "Loading…" : "Refresh"}
            </Button>
          </>
        }
      />

      {list.loading && (
        <LinearProgress aria-label="Loading feedback" sx={{ mb: 2 }} />
      )}

      {list.error && <QueryError message={list.error} onRetry={list.reload} />}

      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 2,
          mb: 2,
        }}
      >
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel id="status-filter-label">Status</InputLabel>
          <Select
            labelId="status-filter-label"
            label="Status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              resetPage();
            }}
          >
            <MenuItem value="">All statuses</MenuItem>
            {FEEDBACK_STATUSES.map((value) => (
              <MenuItem key={value} value={value}>
                {formatLabel(value)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel id="type-filter-label">Type</InputLabel>
          <Select
            labelId="type-filter-label"
            label="Type"
            value={type}
            onChange={(event) => {
              setType(event.target.value);
              resetPage();
            }}
          >
            <MenuItem value="">All types</MenuItem>
            {FEEDBACK_TYPES.map((value) => (
              <MenuItem key={value} value={value}>
                {typeLabel(value)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel id="category-filter-label">Category</InputLabel>
          <Select
            labelId="category-filter-label"
            label="Category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              resetPage();
            }}
          >
            <MenuItem value="">All categories</MenuItem>
            {FEEDBACK_CATEGORIES.map((value) => (
              <MenuItem key={value} value={value}>
                {formatLabel(value)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <Box
          component="form"
          onSubmit={handleSearch}
          role="search"
          sx={{ display: "flex", gap: 1 }}
        >
          <TextField
            size="small"
            label="Search name, email or comments"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            sx={{ minWidth: 260 }}
          />
          <Button
            type="submit"
            variant="outlined"
            sx={{ textTransform: "none", fontWeight: 600 }}
          >
            Search
          </Button>
          {search && (
            <Button
              type="button"
              onClick={() => {
                setSearchInput("");
                setSearch("");
                resetPage();
              }}
              sx={{ textTransform: "none" }}
            >
              Clear
            </Button>
          )}
        </Box>
      </Box>

      <SimpleTable
        label="Feedback list"
        rows={rows}
        getKey={(row) => row.id}
        empty="No feedback found for these filters."
        columns={[
          {
            key: "serial",
            header: "#",
            align: "right",
            render: (row) => row.serial,
          },
          {
            key: "status",
            header: "Status",
            render: (row) => <StatusChip status={row.status} />,
          },
          {
            key: "name",
            header: "Name",
            render: (row) => row.name ?? "Anonymous",
          },
          {
            key: "email",
            header: "Email",
            render: (row) => (
              <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>
                {row.email ?? "—"}
              </Typography>
            ),
          },
          {
            key: "category",
            header: "Category",
            render: (row) => (row.category ? formatLabel(row.category) : "—"),
          },
          {
            key: "type",
            header: "Type",
            render: (row) => typeLabel(row.type),
          },
          {
            key: "rating",
            header: "Rating",
            render: (row) => scoreLabel(row),
          },
          {
            key: "comments",
            header: "Comments",
            render: (row) => (
              <Typography
                variant="body2"
                sx={{
                  maxWidth: 320,
                  overflowWrap: "anywhere",
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
              >
                {row.comments ?? "—"}
              </Typography>
            ),
          },
          {
            key: "received",
            header: "Received",
            render: (row) => (
              <Typography variant="body2" sx={{ whiteSpace: "nowrap" }}>
                {formatDateTime(row.createdAt)}
              </Typography>
            ),
          },
          {
            key: "actions",
            header: "Actions",
            render: (row) => (
              <Box sx={{ display: "flex", gap: 0.5, whiteSpace: "nowrap" }}>
                <Button
                  type="button"
                  size="small"
                  onClick={() => setSelected(row)}
                  aria-label={`View feedback ${row.serial}`}
                  sx={{ textTransform: "none", fontWeight: 600 }}
                >
                  View
                </Button>
                <Button
                  type="button"
                  size="small"
                  color="error"
                  onClick={() => setToDelete(row)}
                  aria-label={`Delete feedback ${row.serial}`}
                  sx={{ textTransform: "none", fontWeight: 600 }}
                >
                  Delete
                </Button>
              </Box>
            ),
          },
        ]}
      />

      <TablePagination
        component="div"
        count={list.data?.total ?? 0}
        page={page}
        rowsPerPage={rowsPerPage}
        rowsPerPageOptions={[10, 25, 50, 100]}
        onPageChange={(_event, value) => setPage(value)}
        onRowsPerPageChange={(event) => {
          setRowsPerPage(Number(event.target.value));
          resetPage();
        }}
      />

      <FeedbackDetailsDialog
        feedback={selected}
        onClose={() => setSelected(null)}
        onStatusChange={handleStatusChange}
        onDelete={() => selected && setToDelete(selected)}
      />

      <Dialog
        open={toDelete !== null}
        onClose={() => !deleting && setToDelete(null)}
        aria-labelledby="delete-feedback-title"
      >
        <DialogTitle id="delete-feedback-title">
          Delete this feedback?
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            This permanently removes the feedback
            {toDelete?.name ? ` from ${toDelete.name}` : ""}. It cannot be
            undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            type="button"
            onClick={() => setToDelete(null)}
            disabled={deleting}
            sx={{ textTransform: "none" }}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="contained"
            color="error"
            onClick={() => void handleConfirmDelete()}
            disabled={deleting}
            sx={{ textTransform: "none", fontWeight: 700 }}
          >
            {deleting ? "Deleting…" : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={notice !== null}
        autoHideDuration={4000}
        onClose={() => setNotice(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        {notice ? (
          <Alert
            severity={notice.severity}
            variant="filled"
            onClose={() => setNotice(null)}
          >
            {notice.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </Box>
  );
}
