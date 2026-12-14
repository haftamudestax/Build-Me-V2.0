import {
  Alert,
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

import { StatusChip } from "../feedback/StatusChip";
import { formatDateTime, formatLabel } from "../analytics/analyticsUtils";
import { RoleChip } from "./RoleChip";
import { accountStatus, userLabel, type AdminUser } from "./usersApi";

interface UserDetailsDialogProps {
  user: AdminUser | null;
  onClose: () => void;
  onDelete: (user: AdminUser) => void;
}

function Detail({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Box sx={{ mt: 0.25, overflowWrap: "anywhere" }}>{children}</Box>
    </Box>
  );
}

export function UserDetailsDialog({
  user,
  onClose,
  onDelete,
}: UserDetailsDialogProps) {
  return (
    <Dialog
      open={user !== null}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="user-details-title"
    >
      {user && (
        <>
          <DialogTitle
            id="user-details-title"
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
            }}
          >
            {userLabel(user)}

            <IconButton
              aria-label="Close user details"
              onClick={onClose}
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
              <Detail label="Name">
                <Typography variant="body2">{user.name ?? "—"}</Typography>
              </Detail>

              <Detail label="Email">
                {user.email ? (
                  <Link href={`mailto:${user.email}`} variant="body2">
                    {user.email}
                  </Link>
                ) : (
                  <Typography variant="body2">—</Typography>
                )}
              </Detail>

              <Detail label="Role">
                <RoleChip role={user.role} />
              </Detail>

              <Detail label="Status">
                <StatusChip status={accountStatus(user)} />
              </Detail>

              <Detail label="Joined">
                <Typography variant="body2">
                  {user.createdAt ? formatDateTime(user.createdAt) : "—"}
                </Typography>
              </Detail>

              <Detail label="Last signed in">
                <Typography variant="body2">
                  {user.lastSignInAt
                    ? formatDateTime(user.lastSignInAt)
                    : "Never"}
                </Typography>
              </Detail>

              <Detail label="Sign-in method">
                <Typography variant="body2">
                  {user.provider ? formatLabel(user.provider) : "—"}
                </Typography>
              </Detail>

              <Detail label="User ID">
                <Typography variant="caption" sx={{ fontFamily: "monospace" }}>
                  {user.id}
                </Typography>
              </Detail>
            </Box>

            {user.deleteBlockedReason && (
              <Alert severity="info" sx={{ mt: 3 }}>
                {user.deleteBlockedReason}
              </Alert>
            )}
          </DialogContent>

          <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
            {user.email && (
              <Button
                component="a"
                href={`mailto:${user.email}`}
                variant="outlined"
              >
                Send email
              </Button>
            )}

            <Button
              type="button"
              variant="contained"
              color="secondary"
              disabled={user.deleteBlockedReason !== null}
              onClick={() => onDelete(user)}
            >
              Delete user
            </Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
}
