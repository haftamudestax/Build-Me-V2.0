import { Box, Button } from "@mui/material";
import { Cookie } from "lucide-react";

import { openCookiePreferences } from "./consentStore";
import { useConsent } from "./useConsent";

export function CookieSettingsButton() {
  const { needsDecision } = useConsent();

  if (needsDecision) return null;

  return (
    <Button
      type="button"
      onClick={() => openCookiePreferences("floating_button")}
      aria-label="Cookie settings"
      aria-haspopup="dialog"
      sx={{
        position: "fixed",
        left: 16,
        bottom: "calc(16px + env(safe-area-inset-bottom, 0px))",
        zIndex: 1250,

        display: "flex",
        alignItems: "center",
        gap: 1,
        minWidth: 44,
        minHeight: 44,
        px: { xs: 1.25, sm: 2 },
        py: 1,
        borderRadius: "9999px",
        border: "2px solid var(--color-black, #000000)",
        backgroundColor: "var(--color-dark-yellow, #D99B16)",
        color: "var(--color-black, #000000)",
        fontSize: "0.875rem",
        fontWeight: 700,
        textTransform: "none",
        whiteSpace: "nowrap",
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.2)",
        transition: "background-color 160ms ease, box-shadow 160ms ease",

        "&:hover": {
          backgroundColor: "var(--color-light-yellow, #F7B733)",
          boxShadow: "0 6px 16px rgba(0, 0, 0, 0.25)",
        },

        "&:focus-visible": {
          outline: "3px solid var(--color-black, #000000)",
          outlineOffset: 3,
        },

        "@media print": { display: "none" },
      }}
    >
      <Cookie size={18} aria-hidden="true" />
      <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
        Cookie settings
      </Box>
    </Button>
  );
}
