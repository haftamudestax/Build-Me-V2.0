import { useEffect, useRef } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Link, Typography } from "@mui/material";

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

export function CookieBanner() {
  const { reason, needsDecision } = useConsent();
  const reported = useRef(false);

  // Count how often the banner is shown, once per page load.
  useEffect(() => {
    if (!needsDecision || !reason || reported.current) return;

    reported.current = true;
    trackConsentEvent("cookie_consent.banner_shown", {
      reason,
      policyVersion: POLICY_VERSION,
    });
  }, [needsDecision, reason]);

  if (!needsDecision) return null;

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
      {/* All content is arranged vertically in separate rows. */}
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "stretch",
          gap: 2,
        }}
      >
        {/* Row 1: Heading */}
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

        {/* Row 2: Description */}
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

        {/* Row 3: All three action buttons on one row */}
        <Box
          sx={{
            display: "flex",
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 1.5,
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
            variant="text"
            onClick={() => openCookiePreferences("banner")}
            sx={{
              p: 0,
              px: 1,
              py: 0.5,
              minWidth: 0,
              borderRadius: 1,
              fontWeight: 700,
              textTransform: "none",
              bgcolor: "var(--color-amber-100)",
              color: "var(--color-black)",
              textDecoration: "underline",
              textUnderlineOffset: "3px",
              transition: "background-color 150ms ease",
              "&:hover": {
                bgcolor: "var(--color-light-yellow)",
                textDecoration: "underline",
              },
            }}
          >
            Manage preferences
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
