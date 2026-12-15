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

import { CATEGORIES } from "./consentConfig";
import {
  ACCEPT_ALL,
  REJECT_ALL,
  bannerReason,
  type ConsentChoices,
  type PushPermission,
} from "./consentModel";
import {
  acceptAll,
  getConsentSnapshot,
  recordPushPermission,
  rejectAll,
  saveChoices,
} from "./consentStore";
import { OPEN_PREFERENCES_EVENT } from "./consentConfig";
import { currentPushPermission, requestPushPermission } from "./pushPermission";

function permissionNote(permission: PushPermission): string {
  switch (permission) {
    case "granted":
      return "Notifications are allowed in your browser.";
    case "denied":
      return "Notifications are blocked in your browser. To allow them, change this site's permission in your browser settings.";
    case "unsupported":
      return "Your browser does not support notifications.";
    default:
      return "Your browser has not been asked yet.";
  }
}

/** Starts from the saved choice, but only if it still stands. */
function initialChoices(): ConsentChoices {
  const record = getConsentSnapshot();

  return record && bannerReason(record) === null
    ? { analytics: record.analytics, push: record.push }
    : REJECT_ALL;
}

export function CookiePreferencesDialog() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<ConsentChoices>(REJECT_ALL);
  const [permission, setPermission] = useState<PushPermission>("default");
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    function handleOpen(): void {
      setDraft(initialChoices());
      setPermission(currentPushPermission());
      setOpen(true);
    }

    window.addEventListener(OPEN_PREFERENCES_EVENT, handleOpen);

    return () => window.removeEventListener(OPEN_PREFERENCES_EVENT, handleOpen);
  }, []);

  function close(): void {
    setOpen(false);
  }

  function handleSave(): void {
    saveChoices(draft, "preferences");
    close();
  }

  function handleAcceptAll(): void {
    acceptAll("preferences");
    close();
  }

  function handleRejectAll(): void {
    rejectAll("preferences");
    close();
  }

  async function handleAllowInBrowser(): Promise<void> {
    setAsking(true);

    const result = await requestPushPermission();

    setPermission(result);
    recordPushPermission(result);
    setAsking(false);
  }

  const switchFor = (id: "analytics" | "push") => (
    <Switch
      checked={draft[id]}
      disabled={id === "push" && permission === "unsupported"}
      onChange={(event) =>
        setDraft((current) => ({ ...current, [id]: event.target.checked }))
      }
    />
  );

  return (
    <Dialog
      open={open}
      onClose={close}
      fullWidth
      maxWidth="sm"
      scroll="paper"
      aria-labelledby="cookie-preferences-title"
    >
      <DialogTitle
        id="cookie-preferences-title"
        sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}
      >
        Cookie preferences
        <IconButton
          aria-label="Close cookie preferences"
          onClick={close}
          edge="end"
        >
          <span aria-hidden="true">✕</span>
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Typography variant="body2" sx={{ mb: 2, lineHeight: 1.7 }}>
          Choose what you are happy with. You can change this at any time from
          the &ldquo;Cookie settings&rdquo; link on this site.
        </Typography>

        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
          {CATEGORIES.map((category) => (
            <Box
              key={category.id}
              sx={{
                p: 2,
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 1,
              }}
            >
              {category.required ? (
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 2,
                  }}
                >
                  <Typography sx={{ fontWeight: 800 }}>
                    {category.label}
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    Always on
                  </Typography>
                </Box>
              ) : (
                <FormControlLabel
                  sx={{ m: 0, width: "100%", justifyContent: "space-between" }}
                  labelPlacement="start"
                  control={switchFor(category.id as "analytics" | "push")}
                  label={
                    <Typography component="span" sx={{ fontWeight: 800 }}>
                      {category.label}
                    </Typography>
                  }
                />
              )}

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.75, lineHeight: 1.6 }}
              >
                {category.description}
              </Typography>

              {category.id === "push" && (
                <Box sx={{ mt: 1.5 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {permissionNote(permission)}
                  </Typography>

                  {draft.push && permission === "default" && (
                    <Button
                      type="button"
                      variant="outlined"
                      onClick={() => void handleAllowInBrowser()}
                      disabled={asking}
                      sx={{ mt: 1 }}
                    >
                      {asking
                        ? "Waiting for your browser…"
                        : "Allow notifications in your browser"}
                    </Button>
                  )}

                  {permission === "denied" && draft.push && (
                    <Alert severity="info" sx={{ mt: 1 }}>
                      Your browser is blocking notifications, so none can be
                      sent until you allow them there.
                    </Alert>
                  )}
                </Box>
              )}
            </Box>
          ))}
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, gap: 1, flexWrap: "wrap" }}>
        <Button type="button" variant="outlined" onClick={handleRejectAll}>
          Reject all
        </Button>
        <Button type="button" variant="outlined" onClick={handleAcceptAll}>
          Accept all
        </Button>
        <Button type="button" variant="contained" onClick={handleSave}>
          Save preferences
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// Keeps the "everything on" shortcut available to other code.
export { ACCEPT_ALL };
