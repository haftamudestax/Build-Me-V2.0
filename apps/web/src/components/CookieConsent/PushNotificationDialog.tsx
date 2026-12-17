import { useEffect, useState } from "react";
import {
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
import { X } from "lucide-react";

import { OPEN_PUSH_DIALOG_EVENT } from "./consentConfig";
import type { PushPermission } from "./consentModel";
import { recordPushPermission, recordPushPreference } from "./consentStore";
import {
  dialogActionsSx,
  dialogTitleSx,
  dialogTitleTextSx,
  primaryButtonSx,
} from "./consentStyles";
import { currentPushPermission, requestPushPermission } from "./pushPermission";
import { getPushPreference, savePushPreference } from "./pushPreferenceStore";

interface StatusInput {
  permission: PushPermission;
  on: boolean;
  dismissed: boolean;
  saveFailed: boolean;
}

function statusText({
  permission,
  on,
  dismissed,
  saveFailed,
}: StatusInput): string {
  if (permission === "unsupported") {
    return "Your browser does not support notifications. On an iPhone or iPad, add this site to your Home Screen first.";
  }

  if (permission === "denied") {
    return "Notifications are blocked for this site. To allow them, open your browser's site settings, set Notifications to Allow, then come back here.";
  }

  if (saveFailed) {
    return "Your browser is not letting this site save the setting, so notifications stay off.";
  }

  if (dismissed) {
    return "You closed your browser's question, so nothing changed. Switch on again to be asked once more.";
  }

  if (on) return "Notifications are on.";

  return permission === "granted"
    ? "Notifications are off. Your browser still allows them for this site, so you can switch them back on without being asked again."
    : "Notifications are off.";
}

export function PushNotificationDialog() {
  const [open, setOpen] = useState(false);
  const [wanted, setWanted] = useState(false);
  const [permission, setPermission] = useState<PushPermission>("default");
  const [asking, setAsking] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  // Notifications are on only when the visitor wants them AND the browser allows them.
  const on = wanted && permission === "granted";

  useEffect(() => {
    function handleOpen(): void {
      const browser = currentPushPermission();
      const stored = getPushPreference();

      // Losing the browser's permission means the visitor withdrew, so a later
      // "allow" in browser settings must not switch notifications back on.
      if (stored && browser !== "granted") {
        savePushPreference(false);
        recordPushPreference(false, browser);
      }

      setWanted(stored && browser === "granted");
      setPermission(browser);
      setDismissed(false);
      setSaveFailed(false);
      setOpen(true);
    }

    window.addEventListener(OPEN_PUSH_DIALOG_EVENT, handleOpen);

    return () => {
      window.removeEventListener(OPEN_PUSH_DIALOG_EVENT, handleOpen);
    };
  }, []);

  // Follow changes made in the browser's own settings while the dialog is open.
  useEffect(() => {
    if (
      !open ||
      typeof navigator === "undefined" ||
      !navigator.permissions?.query
    ) {
      return;
    }

    let status: PermissionStatus | null = null;
    let cancelled = false;

    navigator.permissions
      .query({ name: "notifications" })
      .then((result) => {
        if (cancelled) return;

        status = result;
        result.onchange = () => setPermission(currentPushPermission());
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;

      if (status) status.onchange = null;
    };
  }, [open]);

  function close(): void {
    setOpen(false);
  }

  function turnOn(browser: PushPermission): void {
    const saved = savePushPreference(true);

    setWanted(saved);
    setSaveFailed(!saved);
    recordPushPreference(saved, browser);
  }

  async function handleToggle(next: boolean): Promise<void> {
    setDismissed(false);
    setSaveFailed(false);

    if (!next) {
      // Only a real change is logged.
      if (wanted) {
        setWanted(false);
        savePushPreference(false);
        recordPushPreference(false, permission);
      }

      return;
    }

    const before = currentPushPermission();

    setPermission(before);

    // Nothing to ask: the browser has already said no, or cannot do it.
    if (before === "denied" || before === "unsupported") return;

    if (before === "granted") {
      turnOn(before);
      return;
    }

    // The browser's own question. It starts straight from the click.
    setAsking(true);

    try {
      const result = await requestPushPermission();

      setPermission(result);
      recordPushPermission(result);

      if (result === "granted") {
        turnOn(result);
      } else {
        // "default" means the visitor closed the question without answering.
        setDismissed(result === "default");
      }
    } finally {
      setAsking(false);
    }
  }

  const cannotTurnOn =
    permission === "unsupported" || (permission === "denied" && !on);

  return (
    <Dialog
      open={open}
      onClose={close}
      fullWidth
      maxWidth="xs"
      aria-labelledby="push-notification-title"
    >
      <DialogTitle component="div" sx={dialogTitleSx}>
        <Typography
          id="push-notification-title"
          component="h2"
          sx={dialogTitleTextSx}
        >
          Push notification settings
        </Typography>

        <IconButton
          aria-label="Close push notification settings"
          onClick={close}
          edge="end"
        >
          <X size={20} aria-hidden="true" />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Typography variant="body2" sx={{ mb: 2, lineHeight: 1.7 }}>
          Notifications are optional, and you can turn them off at any time.
          Your browser will ask for permission the first time you switch them
          on.
        </Typography>

        <Box
          sx={{
            p: 2,
            border: "2px solid",
            borderColor: "divider",
            borderRadius: 1,
          }}
        >
          <FormControlLabel
            sx={{ m: 0, width: "100%", justifyContent: "space-between" }}
            labelPlacement="start"
            control={
              <Switch
                checked={on}
                disabled={asking || cannotTurnOn}
                onChange={(event) => void handleToggle(event.target.checked)}
                slotProps={{ input: { "aria-describedby": "push-status" } }}
              />
            }
            label={
              <Typography component="span" sx={{ fontWeight: 800 }}>
                Enable push notifications
              </Typography>
            }
          />

          <Typography
            id="push-status"
            role="status"
            variant="body2"
            color="text.secondary"
            sx={{ mt: 1, lineHeight: 1.6 }}
          >
            {asking
              ? "Waiting for your browser…"
              : statusText({ permission, on, dismissed, saveFailed })}
          </Typography>
        </Box>
      </DialogContent>

      <DialogActions sx={dialogActionsSx}>
        <Button
          type="button"
          fullWidth
          variant="contained"
          onClick={close}
          sx={primaryButtonSx}
        >
          Done
        </Button>
      </DialogActions>
    </Dialog>
  );
}
