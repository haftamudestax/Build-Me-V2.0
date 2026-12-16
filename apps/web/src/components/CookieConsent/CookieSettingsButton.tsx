import { Box, Button } from "@mui/material";

import { openCookiePreferences } from "./consentStore";
import { useConsent } from "./useConsent";

export function CookieSettingsButton() {
  const { needsDecision } = useConsent();

  if (needsDecision) return null;

  return (
    <Button
      type="button"
      onClick={() => openCookiePreferences("footer")}
      aria-label="Cookie settings"
      aria-haspopup="dialog"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 1,
        minWidth: 44,
        minHeight: 44,
        px: { xs: 1.25, sm: 2 },
        py: 1,
        border: "none",
        color: "var(--color-black, #000000)",
        fontSize: "0.875rem",
        fontWeight: 700,
        textTransform: "none",
        whiteSpace: "nowrap",
        transition: "background-color 160ms ease, box-shadow 160ms ease",

        "&:hover": {
          backgroundColor: "var(--color-light-yellow, #F7B733)",
          boxShadow: "0 6px 16px rgba(0, 0, 0, 0.25)",
        },

        "&:focus-visible": {
          outline: "3px solid var(--color-black, #000000)",
          outlineOffset: 3,
        },

        "@media print": {
          display: "none",
        },
      }}
    >
      <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
        Cookie settings
      </Box>
    </Button>
  );
}
