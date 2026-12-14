import { useCallback, useState, type FormEvent } from "react";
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
  Tooltip,
  Typography,
} from "@mui/material";

import { useApiData } from "../../hooks/useApiData/useApiData";
import { StatusChip } from "../feedback/StatusChip";
import {
  PageHeader,
  QueryError,
  SimpleTable,
} from "../analytics/AnalyticsParts";
import { formatDateTime, formatLabel } from "../analytics/analyticsUtils";
import { RoleChip } from "./RoleChip";
import { UserDetailsDialog } from "./UserDetailsDialog";
import {
  accountStatus,
  fetchUsers,
  removeUser,
  userLabel,
  type AdminUser,
} from "./usersApi";

interface NumberedUser extends AdminUser {
  serial: number;
}

interface Notice {
  severity: "success" | "error";
  message: string;
}

export function UsersPage() {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [role, setRole] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [toDelete, setToDelete] = useState<AdminUser | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const load = useCallback(
    (signal: AbortSignal) =>
      fetchUsers(
        { limit: rowsPerPage, offset: page * rowsPerPage, search, role },
        signal,
      ),
    [page, role, rowsPerPage, search],
  );

  const users = useApiData(load);
  const data = users.data;

  const rows: NumberedUser[] = (data?.items ?? []).map((item, index) => ({
    ...item,
    serial: page * rowsPerPage + index + 1,
  }));

  const filtering = Boolean(role || search);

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

  function askToDelete(user: AdminUser): void {
    setDeleteError(null);
    setToDelete(user);
  }

  function cancelDelete(): void {
    if (deleting) return;

    setToDelete(null);
    setDeleteError(null);
  }

  async function confirmDelete(): Promise<void> {
    if (!toDelete) return;

    setDeleting(true);
    setDeleteError(null);

    try {
      await removeUser(toDelete.id);

      if (selected?.id === toDelete.id) setSelected(null);

      setNotice({
        severity: "success",
        message: `${userLabel(toDelete)} was deleted.`,
      });
      setToDelete(null);

      // Deleting the last row of a page moves back one page.
      if (rows.length === 1 && page > 0) setPage(page - 1);
      else users.reload();
    } catch (caught: unknown) {
      setDeleteError(
        caught instanceof Error
          ? caught.message
          : "Could not delete this user.",
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Box component="main">
      <PageHeader
        title={
          <Box>
            <Typography
              component="h1"
              sx={{
                display: "inline-block",
                color: "var(--color-light-yellow)",
                backgroundColor: "rgba(217, 155, 22, 0.12)",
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
              Users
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
              Everyone who can sign in to this dashboard. A person's role
              decides what they can see.
            </Typography>
          </Box>
        }
        actions={
          <Button
            type="button"
            variant="contained"
            onClick={users.reload}
            disabled={users.loading}
          >
            {users.loading ? "Loading…" : "Refresh"}
          </Button>
        }
      />

      {users.loading && (
        <LinearProgress aria-label="Loading users" sx={{ mb: 2 }} />
      )}

      {users.error && (
        <QueryError message={users.error} onRetry={users.reload} />
      )}

      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 2,
          mb: 2,
        }}
      >
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel id="users-role-label">Role</InputLabel>
          <Select
            labelId="users-role-label"
            label="Role"
            value={role}
            onChange={(event) => {
              setRole(event.target.value);
              resetPage();
            }}
          >
            <MenuItem value="">All roles</MenuItem>
            {(data?.roles ?? []).map((value) => (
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
            label="Search name or email"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            sx={{ minWidth: 260 }}
          />
          <Button type="submit" variant="outlined">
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
            >
              Clear
            </Button>
          )}
        </Box>
      </Box>

      <SimpleTable
        label="Users"
        rows={rows}
        getKey={(row) => row.id}
        empty={filtering ? "No users match these filters." : "No users yet."}
        columns={[
          {
            key: "serial",
            header: "#",
            align: "right",
            render: (row) => row.serial,
          },
          { key: "name", header: "Name", render: (row) => row.name ?? "—" },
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
            key: "role",
            header: "Role",
            render: (row) => <RoleChip role={row.role} />,
          },
          {
            key: "status",
            header: "Status",
            render: (row) => <StatusChip status={accountStatus(row)} />,
          },
          {
            key: "joined",
            header: "Joined",
            render: (row) => (
              <Typography variant="body2" sx={{ whiteSpace: "nowrap" }}>
                {row.createdAt ? formatDateTime(row.createdAt) : "—"}
              </Typography>
            ),
          },
          {
            key: "lastSignIn",
            header: "Last signed in",
            render: (row) => (
              <Typography variant="body2" sx={{ whiteSpace: "nowrap" }}>
                {row.lastSignInAt ? formatDateTime(row.lastSignInAt) : "Never"}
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
                  aria-label={`View user ${row.serial}`}
                >
                  View
                </Button>

                {/* A disabled button cannot show a tooltip, so a span wraps it. */}
                <Tooltip title={row.deleteBlockedReason ?? ""}>
                  <span>
                    <Button
                      type="button"
                      size="small"
                      color="secondary"
                      disabled={row.deleteBlockedReason !== null}
                      onClick={() => askToDelete(row)}
                      aria-label={`Delete user ${row.serial}`}
                    >
                      Delete
                    </Button>
                  </span>
                </Tooltip>
              </Box>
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

      <UserDetailsDialog
        user={selected}
        onClose={() => setSelected(null)}
        onDelete={askToDelete}
      />

      <Dialog
        open={toDelete !== null}
        onClose={cancelDelete}
        aria-labelledby="delete-user-title"
      >
        <DialogTitle id="delete-user-title">Delete this user?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {toDelete ? userLabel(toDelete) : "This user"}
            {toDelete?.email && toDelete.name
              ? ` (${toDelete.email})`
              : ""}{" "}
            will lose access straight away and their account is removed for
            good. This cannot be undone.
          </DialogContentText>

          {deleteError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {deleteError}
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button type="button" onClick={cancelDelete} disabled={deleting}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="contained"
            color="secondary"
            onClick={() => void confirmDelete()}
            disabled={deleting}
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
