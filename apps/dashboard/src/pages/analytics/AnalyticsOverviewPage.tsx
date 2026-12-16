import { Link as RouterLink } from "react-router-dom";
import {
  Box,
  Card,
  CardActionArea,
  CardContent,
  Link as MuiLink,
  Typography,
} from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

import { BRAND } from "../../theme/dashboardTheme";

interface AnalyticsSection {
  title: string;
  description: string;
  to: string;
}

const analyticsSections: AnalyticsSection[] = [
  {
    title: "Navbar Analytics",
    description:
      "Review navigation interactions, logo clicks, and navbar activity.",
    to: "/dashboard/analytics/navbar",
  },
  {
    title: "Hero Analytics",
    description: "Review hero section views and engagement events.",
    to: "/dashboard/analytics/hero",
  },
  {
    title: "Delivery Project Analytics",
    description:
      "Review delivery project activity and submission-related events.",
    to: "/dashboard/analytics/delivery-project",
  },
  {
    title: "Mentor Me Analytics",
    description:
      "Review mentoring selections, form engagement, validation failures, and booking submissions.",
    to: "/dashboard/analytics/mentor-me",
  },
  {
    title: "Coffee With Me Analytics",
    description:
      "Review coffee meeting requests, format selections, form engagement, validation failures, and booking outcomes.",
    to: "/dashboard/analytics/coffee-with-me",
  },
  {
    title: "Technology Ownership Audit",
    description:
      "Review audit engagement, answer selections, completion rates, and results viewed.",
    to: "/dashboard/analytics/ownership-audit",
  },
  {
    title: "Talk To Us",
    description:
      "Review how visitors reach you: section views, WhatsApp and call clicks, messages sent, failures and form errors.",
    to: "/dashboard/analytics/talk-to-us",
  },
  {
    title: "Feedback Analytics",
    description:
      "Review your Net Promoter Score, average rating, and how feedback breaks down by area and type.",
    to: "/dashboard/analytics/feedback",
  },
  {
    title: "Cookie Consent",
    description:
      "Review how visitors answer the cookie banner: accept, reject or choose their own, and who allows analytics and push notifications.",
    to: "/dashboard/analytics/consent",
  },
];

export function AnalyticsOverviewPage() {
  return (
    <Box
      component="main"
      sx={{ display: "flex", flexDirection: "column", gap: 3 }}
    >
      <Box component="header">
        <Typography
          component="h1"
          sx={{
            fontSize: {
              xs: "1.25rem",
              sm: "1.5rem",
              md: "2rem",
              lg: "3rem",
            },
            fontWeight: 700,
            color: "var(--color-slate-400)",
          }}
        >
          Analytics Overview
        </Typography>
        <Typography
          variant="body2"
          sx={{
            mt: 0.5,
            color: "var(--color-light-yellow)",
            fontWeight: 700,
            fontSize: {
              xs: "0.85rem",
              sm: "1rem",
              md: "1.25rem",
              lg: "1.5rem",
            },
          }}
        >
          Monitor activities across the Build Me website.
        </Typography>
      </Box>

      <Box
        component="section"
        aria-label="Analytics sections"
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            md: "repeat(2, minmax(0, 1fr))",
            xl: "repeat(3, minmax(0, 1fr))",
          },
        }}
      >
        {analyticsSections.map((section) => (
          <Card
            key={section.to}
            component="article"
            variant="outlined"
            sx={{
              height: "100%",
              display: "flex",
              flexDirection: "column",
              bgcolor: BRAND.white,
              borderColor: "rgba(0, 0, 0, 0.15)",
              borderTopWidth: 4,
              borderTopColor: BRAND.lightYellow,
              transition: "border-top-color 160ms ease, box-shadow 160ms ease",
              "&:hover": {
                borderTopColor: BRAND.darkYellow,
                boxShadow: "0 6px 18px rgba(0, 0, 0, 0.08)",
              },
            }}
          >
            <CardActionArea
              component={RouterLink}
              to={section.to}
              sx={{
                height: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "stretch",
              }}
            >
              <CardContent
                sx={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  p: 2.5,
                }}
              >
                <Typography
                  component="h2"
                  variant="h6"
                  sx={{ fontWeight: 600, color: BRAND.black }}
                >
                  {section.title}
                </Typography>

                <Typography
                  variant="body2"
                  sx={{
                    mt: 1,
                    flex: 1,
                    color: "rgba(0, 0, 0, 0.65)",
                  }}
                >
                  {section.description}
                </Typography>

                <MuiLink
                  component="span"
                  underline="always"
                  sx={{
                    mt: 2,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 0.5,
                    alignSelf: "flex-start",
                    fontSize: "0.875rem",
                    fontWeight: 600,
                    color: BRAND.black,
                    textDecorationColor: BRAND.darkYellow,
                    textDecorationThickness: "2px",
                    textUnderlineOffset: "4px",
                  }}
                >
                  View analytics
                  <ArrowForwardIcon sx={{ fontSize: "1rem" }} />
                </MuiLink>
              </CardContent>
            </CardActionArea>
          </Card>
        ))}
      </Box>
    </Box>
  );
}
