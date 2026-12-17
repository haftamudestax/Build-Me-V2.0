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
  flex: { xs: 1, sm: "initial" },
  fontWeight: 800,
  textTransform: "none",
  color: "var(--color-black)",
  border: "2px solid var(--color-black)",
  borderRadius: 1,
  whiteSpace: "nowrap",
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
        border: "1px solid rgba(0, 0, 0, 0.12)",
        borderTop: "3px solid var(--color-light-yellow)",
        borderRadius: 2,
        boxShadow: "0 -4px 24px rgba(0, 0, 0, 0.16)",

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
              color: "inherit",
              fontWeight: 700,
              textDecoration: "underline",
            }}
          >
            Cookie Policy
          </Link>
          .
        </Typography>

        {/* Row 3: Accept and Reject buttons */}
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
        </Box>

        {/* Row 4: Manage preferences */}
        <Box>
          <Button
            type="button"
            variant="text"
            onClick={() => openCookiePreferences("banner")}
            sx={{
              p: 0,
              minWidth: 0,
              fontWeight: 700,
              textTransform: "none",
              color: "var(--color-black)",
              textDecoration: "underline",
              "&:hover": {
                bgcolor: "transparent",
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
