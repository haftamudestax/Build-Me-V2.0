import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Link,
  Switch,
  Typography,
} from "@mui/material";
import { X } from "lucide-react";

import {
  CATEGORIES,
  OPEN_PREFERENCES_EVENT,
  PUSH_ENABLED,
} from "./consentConfig";
import type { ConsentChoices } from "./consentModel";
import {
  acceptAll,
  getBannerReason,
  getConsentSnapshot,
  openPushPreferences,
  rejectAll,
  saveChoices,
} from "./consentStore";
import {
  choiceButtonSx,
  dialogActionsSx,
  dialogTitleSx,
  dialogTitleTextSx,
  primaryButtonSx,
} from "./consentStyles";

const NO_CHOICES: ConsentChoices = { analytics: false };

const categoryBoxSx = {
  p: 2,
  border: "2px solid",
  borderColor: "divider",
  borderRadius: 1,
} as const;

const lightYellowSwitchSx = {
  "& .MuiSwitch-switchBase": {
    color: "var(--color-slate-700)",
    "&.Mui-checked": {
      color: "var(--color-light-yellow)",
      "& + .MuiSwitch-track": {
        backgroundColor: "var(--color-dark-yellow)",
        opacity: 1,
      },
    },
    "&.Mui-checked:hover": {
      backgroundColor: "var(--color-amber-50)",
    },
  },
  "& .MuiSwitch-thumb": {
    backgroundColor: "currentColor",
    border: "1px solid var(--color-black)",
  },
  "& .MuiSwitch-track": {
    backgroundColor: "var(--color-slate-200)",
    opacity: 1,
  },
} as const;

/** Starts from the saved choice, but only if it still stands. */
function initialChoices(): ConsentChoices {
  const record = getConsentSnapshot();

  return record && getBannerReason() === null
    ? { analytics: record.analytics }
    : NO_CHOICES;
}

function Description({ id, text }: { id?: string; text: string }) {
  return (
    <Typography
      id={id}
      variant="body2"
      color="text.secondary"
      sx={{ mt: 0.75, lineHeight: 1.6 }}
    >
      {text}
    </Typography>
  );
}

export function CookiePreferencesDialog() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<ConsentChoices>(NO_CHOICES);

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

  function handleOpenNotifications(): void {
    close();
    openPushPreferences();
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
      <DialogTitle component="div" sx={dialogTitleSx}>
        <Typography
          id="cookie-preferences-title"
          component="h2"
          sx={dialogTitleTextSx}
        >
          Cookie preferences
        </Typography>

        <IconButton
          aria-label="Close cookie preferences"
          onClick={close}
          edge="end"
        >
          <X size={20} aria-hidden="true" />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Typography
          variant="body2"
          sx={{
            mb: 2,
            lineHeight: 1.7,
            fontWeight: 700,
          }}
        >
          Choose which cookies you are happy to allow. You can change your
          preferences at any time from the Cookie settings button on this site.
          Read our{" "}
          <Link
            component={RouterLink}
            to="/cookie-policy"
            onClick={close}
            sx={{ color: "inherit", fontWeight: 700 }}
          >
            Cookie Policy
          </Link>
          .
        </Typography>

        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
          {CATEGORIES.map((category) => {
            // Each category is handled by its id, so a new one can never be
            // wired to the wrong switch.
            if (category.id === "necessary") {
              return (
                <Box key={category.id} sx={categoryBoxSx}>
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 2,
                    }}
                  >
                    <Typography
                      sx={{
                        fontWeight: 800,
                        color: "var(--color-light-yellow)",
                      }}
                    >
                      {category.label}
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>
                      Always on
                    </Typography>
                  </Box>

                  <Description text={category.description} />
                </Box>
              );
            }

            return (
              <Box key={category.id} sx={categoryBoxSx}>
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
                        setDraft((current) => ({
                          ...current,
                          analytics: event.target.checked,
                        }))
                      }
                      sx={lightYellowSwitchSx}
                      slotProps={{
                        input: {
                          "aria-describedby": "cookie-analytics-description",
                        },
                      }}
                    />
                  }
                  label={
                    <Typography
                      component="span"
                      sx={{
                        fontWeight: 800,
                        color: "var(--color-light-yellow)",
                      }}
                    >
                      {category.label}
                    </Typography>
                  }
                />

                <Description
                  id="cookie-analytics-description"
                  text={category.description}
                />
              </Box>
            );
          })}
        </Box>

        {PUSH_ENABLED && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="body2" sx={{ lineHeight: 1.7 }}>
              Notifications are managed separately from cookies.
            </Typography>

            <Button
              type="button"
              variant="text"
              onClick={handleOpenNotifications}
              sx={{
                mt: 0.5,
                px: 0,
                fontWeight: 700,
                textTransform: "none",
                color: "var(--color-black, #000000)",
                textDecoration: "underline",
              }}
            >
              Notification settings
            </Button>
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={dialogActionsSx}>
        <Button
          type="button"
          variant="outlined"
          onClick={handleRejectAll}
          sx={choiceButtonSx}
        >
          Reject non-essential
        </Button>

        <Button
          type="button"
          variant="outlined"
          onClick={handleAcceptAll}
          sx={choiceButtonSx}
        >
          Accept all
        </Button>

        <Button
          type="button"
          variant="contained"
          onClick={handleSave}
          sx={primaryButtonSx}
        >
          Save preferences
        </Button>
      </DialogActions>
    </Dialog>
  );
}
