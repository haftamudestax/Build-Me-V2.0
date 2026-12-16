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

import { CATEGORIES, OPEN_PREFERENCES_EVENT } from "./consentConfig";
import type { ConsentChoices } from "./consentModel";
import {
  getConsentSnapshot,
  getBannerReason,
  acceptAll,
  rejectAll,
  saveChoices,
} from "./consentStore";

function initialChoices(): ConsentChoices {
  const record = getConsentSnapshot();

  return record && getBannerReason() === null
    ? { analytics: record.analytics }
    : { analytics: false };
}

export function CookiePreferencesDialog() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<ConsentChoices>({
    analytics: false,
  });

  useEffect(() => {
    function handleOpen(): void {
      setDraft(initialChoices());
      setOpen(true);
    }

    window.addEventListener(OPEN_PREFERENCES_EVENT, handleOpen);

    return () => {
      window.removeEventListener(OPEN_PREFERENCES_EVENT, handleOpen);
    };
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
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          px: 3,
          py: 2,
          fontWeight: 700,
          fontSize: "1.15rem",
          color: "var(--color-light-yellow, #fef08a)",
        }}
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
          Choose which cookies you are happy to allow. You can change your
          preferences at any time from the Cookie settings link on this site.
        </Typography>

        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
          {CATEGORIES.map((category) => (
            <Box
              key={category.id}
              sx={{
                p: 2,
                border: "2px solid",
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
                  sx={{
                    m: 0,
                    width: "100%",
                    justifyContent: "space-between",
                  }}
                  labelPlacement="start"
                  control={
                    <Switch
                      checked={draft.analytics}
                      onChange={(event) =>
                        setDraft({ analytics: event.target.checked })
                      }
                    />
                  }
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
            </Box>
          ))}
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, gap: 1, flexWrap: "wrap" }}>
        <Button
          type="button"
          variant="outlined"
          onClick={handleRejectAll}
          sx={{
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 2,
            px: 2.25,
            py: 0.85,
            backdropFilter: "blur(8px)",
            borderColor: "rgba(148, 163, 184, 0.35)",
            color: "inherit",
            transition: "all 180ms cubic-bezier(0.22, 1, 0.36, 1)",
            "&:hover": {
              borderColor: "rgba(148, 163, 184, 0.75)",
              bgcolor: "rgba(148, 163, 184, 0.12)",
              boxShadow: "0 6px 18px rgba(0, 0, 0, 0.18)",
            },
          }}
        >
          Reject non-essential
        </Button>

        <Button
          type="button"
          variant="contained"
          onClick={handleAcceptAll}
          sx={{
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 2,
            px: 2.5,
            py: 0.85,
            bgcolor: "var(--color-amber-400, #fbbf24)",
            color: "#1c1917",
            boxShadow: "0 2px 8px rgba(251, 191, 36, 0.25)",
            transition: "all 160ms ease",
            "&:hover": {
              bgcolor: "var(--color-amber-300, #fcd34d)",
              boxShadow: "0 6px 16px rgba(251, 191, 36, 0.35)",
              transform: "translateY(-1px)",
            },
            "&:active": {
              transform: "translateY(0)",
            },
          }}
        >
          Accept all
        </Button>

        <Button
          type="button"
          variant="contained"
          onClick={handleSave}
          disableElevation
          sx={{
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 2,
            px: 2.5,
            py: 0.85,
            bgcolor: "var(--color-amber-500, #f59e0b)",
            color: "#1c1917",
            transition: "all 160ms ease",
            "&:hover": {
              bgcolor: "var(--color-amber-400, #fbbf24)",
              transform: "translateY(-1px)",
            },
            "&:active": {
              transform: "translateY(0)",
            },
          }}
        >
          Save preferences
        </Button>
      </DialogActions>
    </Dialog>
  );
}
