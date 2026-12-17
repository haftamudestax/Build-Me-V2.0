import { useEffect, useRef } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Link, Typography } from "@mui/material";

import { trackConsentEvent } from "./consentAnalytics";
import { POLICY_VERSION } from "./consentConfig";
import { acceptAll, openCookiePreferences, rejectAll } from "./consentStore";
import { useConsent } from "./useConsent";

const choiceButtonSx = {
  minWidth: { xs: 0, sm: 130 },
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
        maxWidth: 1000,
        mx: "auto",

        maxHeight: { xs: "50dvh", sm: "40dvh" },
        overflowY: "auto",
        overscrollBehavior: "contain",

        bgcolor: "var(--color-white)",
        border: "1px solid rgba(0, 0, 0, 0.12)",
        borderTop: "3px solid var(--color-light-yellow)",
        borderRadius: 2,
        boxShadow: "0 -4px 24px rgba(0, 0, 0, 0.16)",

        px: { xs: 2, sm: 3 },
        py: { xs: 1.75, sm: 2 },
      }}
    >
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          alignItems: { xs: "stretch", md: "center" },
          gap: { xs: 1.5, sm: 2 },
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            id="cookie-banner-title"
            component="h2"
            sx={{
              fontWeight: 800,
              fontSize: { xs: "1rem", sm: "1.0625rem" },
            }}
          >
            Your cookie choices
          </Typography>

          <Typography variant="body2" sx={{ mt: 0.5, lineHeight: 1.55 }}>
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

        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 1,
            flexShrink: 0,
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

          <Button
            type="button"
            variant="text"
            onClick={() => openCookiePreferences("banner")}
            sx={{
              flex: { xs: "1 0 100%", sm: "initial" },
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
