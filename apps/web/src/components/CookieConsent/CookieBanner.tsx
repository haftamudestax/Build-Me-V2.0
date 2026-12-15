import { useEffect, useRef } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Link, Typography } from "@mui/material";

import { trackConsentEvent } from "./consentAnalytics";
import { POLICY_VERSION } from "./consentConfig";
import { acceptAll, openCookiePreferences, rejectAll } from "./consentStore";
import { useConsent } from "./useConsent";

// Accept and Reject share one style on purpose: refusing must be as easy as
// accepting.
const choiceButtonSx = {
  minWidth: 130,
  fontWeight: 800,
  textTransform: "none",
  color: "var(--color-black)",
  border: "2px solid var(--color-black)",
  borderRadius: 1,
  "&:hover": {
    border: "2px solid var(--color-black)",
    bgcolor:
      "color-mix(in srgb, var(--color-light-yellow) 30%, var(--color-white))",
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
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1290,
        bgcolor: "var(--color-white)",
        borderTop: "3px solid var(--color-light-yellow)",
        boxShadow: "0 -8px 24px rgba(0, 0, 0, 0.18)",
        px: { xs: 2, sm: 3 },
        py: 2,
      }}
    >
      <Box
        sx={{
          maxWidth: 1200,
          mx: "auto",
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          alignItems: { md: "center" },
          gap: 2,
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            id="cookie-banner-title"
            component="h2"
            sx={{ fontWeight: 800, fontSize: "1.0625rem" }}
          >
            Your cookie choices
          </Typography>

          <Typography variant="body2" sx={{ mt: 0.5, lineHeight: 1.6 }}>
            {reason === "policy_updated"
              ? "We have updated our cookie policy, so we are asking again. "
              : ""}
            We use cookies to keep this site working. With your permission we
            also use them to understand how it is used and to send
            notifications. Read our{" "}
            <Link
              component={RouterLink}
              to="/cookie-policy"
              sx={{ color: "inherit", fontWeight: 700 }}
            >
              Cookie Policy
            </Link>
            .
          </Typography>
        </Box>

        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
          <Button
            type="button"
            variant="outlined"
            sx={choiceButtonSx}
            onClick={() => rejectAll("banner")}
          >
            Reject all
          </Button>

          <Button
            type="button"
            variant="outlined"
            sx={choiceButtonSx}
            onClick={() => acceptAll("banner")}
          >
            Accept all
          </Button>

          <Button
            type="button"
            variant="text"
            onClick={() => openCookiePreferences("banner")}
            sx={{
              fontWeight: 700,
              textTransform: "none",
              color: "var(--color-black)",
              textDecoration: "underline",
            }}
          >
            Manage preferences
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
