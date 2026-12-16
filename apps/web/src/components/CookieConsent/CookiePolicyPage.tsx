import { useEffect } from "react";
import {
  Box,
  Container,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

import { trackConsentEvent } from "./consentAnalytics";
import {
  CATEGORIES,
  CONSENT_MAX_AGE_DAYS,
  INVENTORY,
  INVENTORY_CATEGORY_LABELS,
  POLICY_LAST_UPDATED,
  POLICY_VERSION,
} from "./consentConfig";
import { CookieSettingsLink } from "./";

const categoryLabel = (id: string): string =>
  CATEGORIES.find((category) => category.id === id)?.label ?? id;

export function CookiePolicyPage() {
  useEffect(() => {
    trackConsentEvent("cookie_consent.policy_viewed", {
      policyVersion: POLICY_VERSION,
    });
  }, []);

  return (
    <Container component="main" maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
      <Typography component="h1" variant="h3" sx={{ fontWeight: 900, mb: 1 }}>
        Cookie Policy
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
        Last updated {POLICY_LAST_UPDATED} (version {POLICY_VERSION})
      </Typography>

      <Box component="section" sx={{ mb: 4 }}>
        <Typography component="h2" variant="h5" sx={{ fontWeight: 800, mb: 1 }}>
          What are cookies?
        </Typography>
        <Typography sx={{ lineHeight: 1.8 }}>
          Cookies are small files that a website saves in your browser. This
          policy also covers similar technologies, such as anonymous IDs and
          browser settings, and explains what each one is for.
        </Typography>
      </Box>

      <Box component="section" sx={{ mb: 4 }}>
        <Typography component="h2" variant="h5" sx={{ fontWeight: 800, mb: 1 }}>
          Your choices
        </Typography>
        <Typography sx={{ lineHeight: 1.8, mb: 2 }}>
          Apart from the strictly necessary items, nothing is used unless you
          say yes. You can change your mind at any time, and your choice is
          remembered for{" "}
          {CONSENT_MAX_AGE_DAYS === 365
            ? "12 months"
            : `${CONSENT_MAX_AGE_DAYS} days`}
          .
        </Typography>

        <Box component="ul" sx={{ pl: 3, m: 0, mb: 2 }}>
          {CATEGORIES.map((category) => (
            <Typography
              component="li"
              key={category.id}
              sx={{ mb: 1, lineHeight: 1.7 }}
            >
              <strong>{category.label}.</strong> {category.description}
            </Typography>
          ))}
        </Box>

        <CookieSettingsLink from="policy_page" variant="contained">
          Change my cookie settings
        </CookieSettingsLink>
      </Box>

      <Box component="section" sx={{ mb: 4 }}>
        <Typography
          component="h2"
          variant="h5"
          sx={{ fontWeight: 800, mb: 1.5 }}
        >
          What we use
        </Typography>

        <TableContainer component={Paper} variant="outlined">
          <Table aria-label="Cookies and similar technologies we use">
            <TableHead>
              <TableRow>
                {["Name", "Type", "What it is for", "Category", "How long"].map(
                  (heading) => (
                    <TableCell key={heading} sx={{ fontWeight: 800 }}>
                      {heading}
                    </TableCell>
                  ),
                )}
              </TableRow>
            </TableHead>
            <TableBody>
              {INVENTORY.map((item) => (
                <TableRow key={item.name}>
                  <TableCell sx={{ fontFamily: "monospace" }}>
                    {item.name}
                  </TableCell>
                  <TableCell>{item.kind}</TableCell>
                  <TableCell>{item.purpose}</TableCell>
                  <TableCell>{categoryLabel(item.category)}</TableCell>
                  <TableCell>{item.duration}</TableCell>
                  <TableCell>
                    {INVENTORY_CATEGORY_LABELS[item.category]}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <Box component="section" sx={{ mb: 4 }}>
        <Typography component="h2" variant="h5" sx={{ fontWeight: 800, mb: 1 }}>
          Notifications
        </Typography>
        <Typography sx={{ lineHeight: 1.8 }}>
          If you switch on push notifications, your browser will ask you
          separately before it allows any. You can turn notifications off here
          and also in your browser&rsquo;s site settings. Switching them off
          here stops us sending them; your browser keeps its own permission
          until you change it there.
        </Typography>
      </Box>

      <Box component="section">
        <Typography component="h2" variant="h5" sx={{ fontWeight: 800, mb: 1 }}>
          Questions
        </Typography>
        <Typography sx={{ lineHeight: 1.8 }}>
          If you have a question about this policy, use the{" "}
          <a href="/#talk-to-us">Talk to Us</a> section and we will reply.
        </Typography>
      </Box>
    </Container>
  );
}
