import { useState, type ReactNode } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Typography,
} from "@mui/material";
import { CircleCheck, Layers, Monitor, Server } from "lucide-react";

import { useVisibilityAnalytics } from "../../hooks/useTracking/useVisibilityAnalytics";
import { TalkToUsContactCards } from "./TalkToUsContactCards";
import { TalkToUsMessageForm } from "./TalkToUsMessageForm";
import { trackTalkToUs } from "./talkToUsAnalytics";
import type { TalkToUsReceipt } from "./talkToUsSubmit";
import { emptyTalkToUs, type TalkToUsValues } from "./talkToUsValidation";

interface SentState extends TalkToUsReceipt {
  email: string;
}

interface ServiceSummary {
  id: string;
  title: string;
  description: string;
  icon: ReactNode;
  /** Short topics shown as small tags under the description. */
  topics: string[];
}

// Edit the wording and tags here. Keep each description to about three lines.
const SERVICES: ServiceSummary[] = [
  {
    id: "frontend",
    title: "Frontend Applications",
    description:
      "Fast, accessible interfaces that your customers enjoy using. Responsive websites and application front ends, built with care for usability, performance and clean, maintainable code.",
    icon: <Monitor size={22} aria-hidden="true" />,
    topics: [
      "HTML",
      "JavaScript",
      "TypeScript",
      "React",
      "React Redux",
      "Zustand",
      "Responsive design",
    ],
  },
  {
    id: "backend",
    title: "Backend Applications",
    description:
      "The reliable engine behind your product. Secure, well-structured APIs, databases and integrations that are ready to grow with your business.",
    icon: <Server size={22} aria-hidden="true" />,
    topics: [
      "Node.js",
      "Python",
      "FastAPI",
      "PostgreSQL",
      "Drizzle ORM",
      "MongoDB",
      "APIs",
    ],
  },
  {
    id: "full-stack",
    title: "Full-Stack Applications",
    description:
      "One person responsible for the whole build, from the screen to the database. A complete application, delivered end to end with clear communication and a handover you can own.",
    icon: <Layers size={22} aria-hidden="true" />,
    topics: [
      "End-to-end delivery",
      "Web apps",
      "Monorepo",
      "Turborepo",
      "Handover",
    ],
  },
];

export function TalkToUsSection() {
  const [sectionElement, setSectionElement] = useState<HTMLElement | null>(
    null,
  );
  const [draft, setDraft] = useState<TalkToUsValues>(emptyTalkToUs);
  const [sent, setSent] = useState<SentState | null>(null);

  useVisibilityAnalytics(sectionElement, {
    eventName: "talk_to_us.viewed",
    enabled: true,
  });

  function handleSent(receipt: TalkToUsReceipt): void {
    setSent({ ...receipt, email: draft.email.trim() });
    setDraft(emptyTalkToUs);
  }

  return (
    <Box
      ref={setSectionElement}
      component="section"
      id="talk-to-us"
      aria-labelledby="talk-to-us-title"
      sx={{
        width: "100%",
        py: { xs: 6, md: 8 },
        backgroundColor: "background.default",
        scrollMarginTop: 80,
        backgroundImage: `linear-gradient(
              90deg,
              var(--color-white) 0%,
              color-mix(in srgb, var(--color-light-yellow) 40%, var(--color-white)) 100%
            )`,
      }}
    >
      <Container maxWidth="lg">
        {/* Top: what I build */}
        <Box
          sx={{
            textAlign: { xs: "left", md: "center" },
            maxWidth: 760,
            mx: "auto",
            mb: { xs: 4, md: 5 },
          }}
        >
          <Typography
            id="talk-to-us-title"
            component="h2"
            sx={{
              fontSize: { xs: "2rem", md: "2.5rem" },
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
              color: "#111318",
              mb: 2,
            }}
          >
            Talk to{" "}
            <Box component="span" sx={{ color: "var(--color-dark-yellow)" }}>
              Me
            </Box>
          </Typography>

          <Typography
            component="p"
            sx={{
              color: "#30343B",
              fontSize: { xs: "1rem", md: "1.125rem" },
              lineHeight: 1.7,
            }}
          >
            Technology works best when you understand it and own it. I design
            and build web applications for business owners and founders: the
            part your customers see, the part that powers it behind the scenes,
            or the whole product from start to finish.
          </Typography>
        </Box>

        <Box
          component="ul"
          aria-label="Services"
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "minmax(0, 1fr)",
              md: "repeat(3, minmax(0, 1fr))",
            },
            gap: { xs: 2, md: 3 },
            m: 0,
            mb: { xs: 5, md: 7 },
            p: 0,
            listStyle: "none",
          }}
        >
          {SERVICES.map((service) => (
            <Box
              component="li"
              key={service.id}
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: 1.5,
                p: { xs: 2.5, md: 3 },
                minWidth: 0,
                bgcolor: "rgba(255, 255, 255, 0.85)",
                border: 1,
                borderColor:
                  "color-mix(in srgb, var(--color-light-yellow) 40%, var(--color-white))",
                borderRadius: 3,
                boxShadow: "0 2px 10px rgba(15, 23, 42, 0.05)",
              }}
            >
              <Box
                aria-hidden="true"
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 44,
                  height: 44,
                  borderRadius: 2.5,
                  bgcolor:
                    "color-mix(in srgb, var(--color-dark-yellow) 12%, transparent)",
                  color: "var(--color-dark-yellow)",
                }}
              >
                {service.icon}
              </Box>

              <Typography
                component="h3"
                sx={{
                  fontSize: "1.125rem",
                  fontWeight: 800,
                  color: "#111318",
                }}
              >
                {service.title}
              </Typography>

              <Typography
                component="p"
                variant="body2"
                sx={{ color: "#30343B", lineHeight: 1.7 }}
              >
                {service.description}
              </Typography>

              <Box
                component="ul"
                aria-label={`${service.title} topics`}
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 1,
                  m: 0,
                  mt: "auto",
                  pt: 0.5,
                  p: 0,
                  listStyle: "none",
                }}
              >
                {service.topics.map((topic) => (
                  <Box
                    component="li"
                    key={topic}
                    sx={{
                      px: 1.25,
                      py: 0.5,
                      bgcolor:
                        "color-mix(in srgb, var(--color-light-yellow) 22%, var(--color-white))",
                      color: "#111318",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      lineHeight: 1.2,
                    }}
                  >
                    {topic}
                  </Box>
                ))}
              </Box>
            </Box>
          ))}
        </Box>

        {/* Bottom: ways to get in touch */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "minmax(0, 1fr)",
              md: "minmax(0, 0.9fr) minmax(0, 1.1fr)",
            },
            columnGap: { md: 8 },
            rowGap: 4,
            alignItems: "start",
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              component="h3"
              sx={{
                fontSize: { xs: "1.5rem", md: "1.75rem" },
                fontWeight: 800,
                lineHeight: 1.2,
                letterSpacing: "-0.02em",
                color: "#111318",
                mb: 1.5,
              }}
            >
              Reach me directly
            </Typography>

            <Typography
              component="p"
              sx={{
                color: "#30343B",
                fontSize: { xs: "1rem", md: "1.0625rem" },
                lineHeight: 1.65,
                mb: 3,
                maxWidth: "42ch",
              }}
            >
              Choose whatever is easiest for you. Every message reaches the
              Technology Owner directly.
            </Typography>

            <TalkToUsContactCards
              onWhatsApp={() => trackTalkToUs("talk_to_us.whatsapp_clicked")}
              onCall={() => trackTalkToUs("talk_to_us.call_clicked")}
            />
          </Box>

          <Card
            elevation={0}
            sx={{
              minWidth: 0,
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 4,
              boxShadow: "0 20px 50px rgba(15, 23, 42, 0.08)",
            }}
          >
            <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
              {sent ? (
                <Box sx={{ textAlign: "center", py: 2 }}>
                  <Box
                    aria-hidden="true"
                    sx={{ color: "var(--color-dark-yellow)", mb: 1 }}
                  >
                    <CircleCheck size={48} />
                  </Box>

                  <Typography variant="h6" component="h3" gutterBottom>
                    Message sent
                  </Typography>
                  <Typography variant="body1" gutterBottom>
                    {sent.email
                      ? `We will reply to ${sent.email}.`
                      : "We will reply as soon as we can."}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Your reference: <strong>{sent.reference}</strong>
                  </Typography>

                  <Button
                    type="button"
                    variant="outlined"
                    onClick={() => setSent(null)}
                    sx={{ mt: 3 }}
                  >
                    Send another message
                  </Button>
                </Box>
              ) : (
                <>
                  <Typography variant="h6" component="h3" sx={{ mb: 2.5 }}>
                    Send a message
                  </Typography>

                  <TalkToUsMessageForm
                    values={draft}
                    onChange={setDraft}
                    onSent={handleSent}
                  />
                </>
              )}
            </CardContent>
          </Card>
        </Box>
      </Container>
    </Box>
  );
}
