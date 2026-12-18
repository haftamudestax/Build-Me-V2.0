import { useEffect, useRef, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, IconButton, Link, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";

import { trackConsentEvent } from "./consentAnalytics";
import { POLICY_VERSION } from "./consentConfig";
import { acceptAll, openCookiePreferences, rejectAll } from "./consentStore";
import { useConsent } from "./useConsent";

const acceptButtonSx = {
  textTransform: "none",
  fontWeight: 700,
  borderRadius: 1.5,
  px: 2.5,
  py: 0.85,
  bgcolor: "var(--color-light-yellow)",
  color: "var(--color-black)",
  border: "1.5px solid var(--color-black)",
  boxShadow: "0 2px 8px var(--color-amber-100)",
  transition: "background-color 150ms ease, transform 150ms ease",
  "&:hover": {
    bgcolor: "var(--color-dark-yellow)",
    transform: "translateY(-1px)",
  },
  "&:active": {
    transform: "translateY(0)",
  },
} as const;

const rejectButtonSx = {
  textTransform: "none",
  fontWeight: 600,
  borderRadius: 1.5,
  px: 2.25,
  py: 0.85,
  bgcolor: "var(--color-white)",
  color: "var(--color-black)",
  borderColor: "var(--color-slate-300)",
  transition: "background-color 150ms ease, border-color 150ms ease",
  "&:hover": {
    bgcolor: "var(--color-slate-50)",
    borderColor: "var(--color-black)",
  },
} as const;

const preferencesButtonSx = {
  minWidth: 0,
  px: 2.25,
  py: 0.85,
  borderRadius: 1.5,
  fontWeight: 700,
  textTransform: "none",
  bgcolor: "var(--color-amber-100)",
  color: "var(--color-black)",
  border: "1.5px solid var(--color-amber-200)",
  textDecoration: "none",
  transition:
    "background-color 150ms ease, border-color 150ms ease, transform 150ms ease",
  "&:hover": {
    bgcolor: "var(--color-light-yellow)",
    borderColor: "var(--color-dark-yellow)",
    textDecoration: "none",
    transform: "translateY(-1px)",
  },
  "&:active": {
    transform: "translateY(0)",
  },
} as const;

export function CookieBanner() {
  const { reason, needsDecision } = useConsent();
  const [dismissed, setDismissed] = useState(false);
  const reported = useRef(false);

  // Count how often the banner is shown, once per page load.
  useEffect(() => {
    if (!needsDecision || !reason || dismissed || reported.current) return;

    reported.current = true;
    trackConsentEvent("cookie_consent.banner_shown", {
      reason,
      policyVersion: POLICY_VERSION,
    });
  }, [needsDecision, reason, dismissed]);

  // Closing the banner does not accept or reject cookies.
  if (!needsDecision || dismissed) return null;

  return (
    <Box
      component="section"
      aria-labelledby="cookie-banner-title"
      sx={{
        position: "fixed",
        left: { xs: 1.5, sm: 2 },
        right: { xs: 1.5, sm: 2 },
        bottom: "max(12px, env(safe-area-inset-bottom))",
        zIndex: 1290,

        width: "auto",
        maxWidth: 850,
        mx: "auto",

        maxHeight: { xs: "55dvh", sm: "45dvh" },
        overflowY: "auto",
        overscrollBehavior: "contain",

        bgcolor: "var(--color-white)",
        color: "var(--color-black)",
        border: "1.5px solid var(--color-slate-200)",
        borderTop: "3px solid var(--color-light-yellow)",
        borderRadius: 2,
        boxShadow: "0 -4px 24px var(--color-amber-50)",

        px: { xs: 2, sm: 3 },
        py: { xs: 2, sm: 2.5 },
      }}
    >
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "stretch",
          gap: 2,
        }}
      >
        {/* Banner heading and close button */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
          }}
        >
          <Typography
            id="cookie-banner-title"
            component="h2"
            sx={{
              fontWeight: 800,
              fontSize: { xs: "1rem", sm: "1.125rem" },
              color: "var(--color-black)",
            }}
          >
            Your cookie choices
          </Typography>

          <IconButton
            type="button"
            aria-label="Close cookie banner"
            title="Close cookie banner"
            onClick={() => setDismissed(true)}
            size="small"
            sx={{
              color: "var(--color-black)",
              border: "1px solid var(--color-slate-200)",
              borderRadius: 1.5,
              flexShrink: 0,
              "&:hover": {
                bgcolor: "var(--color-amber-100)",
                borderColor: "var(--color-dark-yellow)",
              },
            }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>

        <Typography
          variant="body2"
          sx={{
            lineHeight: 1.6,
            overflowWrap: "break-word",
            color: "var(--color-black)",
          }}
        >
          {reason === "policy_updated"
            ? "We have updated our cookie policy, so we are asking again. "
            : ""}
          We use cookies to keep this site working. With your permission we also
          use them to understand how it is used and to send notifications. Read
          our{" "}
          <Link
            component={RouterLink}
            to="/cookie-policy"
            sx={{
              color: "var(--color-black)",
              bgcolor: "var(--color-amber-50)",
              px: 0.5,
              borderRadius: 0.5,
              fontWeight: 700,
              textDecoration: "underline",
              textUnderlineOffset: "3px",
              "&:hover": {
                bgcolor: "var(--color-amber-100)",
              },
            }}
          >
            Cookie Policy
          </Link>
          .
        </Typography>

        <Box
          sx={{
            display: "flex",
            flexDirection: "row",
            flexWrap: "wrap",
            gap: { xs: 1.5, sm: 2.5 },
            alignItems: "center",
          }}
        >
          <Button
            type="button"
            variant="outlined"
            sx={rejectButtonSx}
            onClick={() => rejectAll("banner")}
          >
            Reject all
          </Button>

          <Button
            type="button"
            variant="contained"
            disableElevation
            sx={acceptButtonSx}
            onClick={() => acceptAll("banner")}
          >
            Accept all
          </Button>

          <Button
            type="button"
            variant="outlined"
            sx={preferencesButtonSx}
            onClick={() => openCookiePreferences("banner")}
          >
            Manage preferences
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
