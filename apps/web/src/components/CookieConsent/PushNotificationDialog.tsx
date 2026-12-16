import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Switch,
  Typography,
} from "@mui/material";

import { OPEN_PUSH_DIALOG_EVENT } from "./consentConfig";
import type { PushPermission } from "./consentModel";
import { currentPushPermission, requestPushPermission } from "./pushPermission";
import { recordPushPermission } from "./consentStore";
import { getPushPreference, savePushPreference } from "./pushPreferenceStore";

function permissionMessage(permission: PushPermission): string {
  switch (permission) {
    case "granted":
      return "Notifications are allowed in your browser.";
    case "denied":
      return "Notifications are blocked. Change this site's permission in your browser settings to allow them.";
    case "unsupported":
      return "Your browser does not support notifications.";
    default:
      return "Your browser has not been asked for notification permission yet.";
  }
}

export function PushNotificationDialog() {
  const [open, setOpen] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [permission, setPermission] = useState<PushPermission>("default");
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    function handleOpen(): void {
      setEnabled(getPushPreference());
      setPermission(currentPushPermission());
      setOpen(true);
    }

    window.addEventListener(OPEN_PUSH_DIALOG_EVENT, handleOpen);

    return () => {
      window.removeEventListener(OPEN_PUSH_DIALOG_EVENT, handleOpen);
    };
  }, []);

  function close(): void {
    setOpen(false);
  }

  async function handleToggle(nextEnabled: boolean): Promise<void> {
    if (!nextEnabled) {
      setEnabled(false);
      savePushPreference(false);
      return;
    }

    setEnabled(true);
    savePushPreference(true);

    const currentPermission = currentPushPermission();
    setPermission(currentPermission);

    if (currentPermission === "default") {
      setAsking(true);

      try {
        const result = await requestPushPermission();
        setPermission(result);
        recordPushPermission(result);
      } finally {
        setAsking(false);
      }
    }
  }

  async function handleAllowInBrowser(): Promise<void> {
    setAsking(true);

    try {
      const result = await requestPushPermission();
      setPermission(result);
      recordPushPermission(result);
    } finally {
      setAsking(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      fullWidth
      maxWidth="xs"
      aria-labelledby="push-notification-title"
    >
      <DialogTitle
        id="push-notification-title"
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          fontWeight: 700,
        }}
      >
        Push notification settings
        <IconButton
          aria-label="Close push notification settings"
          onClick={close}
        >
          <span aria-hidden="true">✕</span>
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Typography variant="body2" sx={{ mb: 2, lineHeight: 1.7 }}>
          Choose whether you want to receive notifications from Build Me. You
          can change this preference at any time.
        </Typography>

        <Box
          sx={{
            p: 2,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 2,
          }}
        >
          <FormControlLabel
            sx={{ m: 0, width: "100%", justifyContent: "space-between" }}
            labelPlacement="start"
            control={
              <Switch
                checked={enabled}
                disabled={permission === "unsupported" || asking}
                onChange={(event) => void handleToggle(event.target.checked)}
              />
            }
            label={
              <Typography sx={{ fontWeight: 700 }}>
                Enable push notifications
              </Typography>
            }
          />

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 1, lineHeight: 1.6 }}
          >
            {permissionMessage(permission)}
          </Typography>
        </Box>

        {permission === "denied" && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            Your browser is blocking notifications. Enable permission for this
            website in your browser settings.
          </Alert>
        )}

        {permission === "unsupported" && (
          <Alert severity="info" sx={{ mt: 2 }}>
            Push notifications are not supported by this browser.
          </Alert>
        )}

        {enabled && permission === "default" && (
          <Button
            fullWidth
            variant="outlined"
            onClick={() => void handleAllowInBrowser()}
            disabled={asking}
            sx={{ mt: 2, textTransform: "none" }}
          >
            {asking
              ? "Waiting for your browser…"
              : "Allow notifications in your browser"}
          </Button>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button
          type="button"
          fullWidth
          disableElevation
          onClick={close}
          sx={{
            textTransform: "none",
            fontWeight: 700,
            fontSize: "0.95rem",
            py: 0.9,
            borderRadius: 0,
            bgcolor: "#f5b800",
            color: "#000000",
            border: "1.5px solid #000000",
            transition: "background-color 150ms ease, transform 150ms ease",
            "&:hover": {
              bgcolor: "#e5ac00",
            },
            "&:active": {
              transform: "scale(0.99)",
            },
          }}
        >
          Done
        </Button>
      </DialogActions>
    </Dialog>
  );
}
