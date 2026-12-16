import { useState, type ReactNode } from "react";
import {
  Box,
  Button,
  ButtonBase,
  Dialog,
  IconButton,
  Typography,
} from "@mui/material";
import {
  ArrowRight,
  CircleCheck,
  MessageCircle,
  MessageSquare,
  Phone,
  Rocket,
  X,
  Zap,
} from "lucide-react";

import { openGetQuickWins } from "../GetQuickWins/openGetQuickWins";
import { openWorkWithMe } from "../WorkWithMe/openWorkWithMe";
import { TalkToUsMessageWizard } from "./TalkToUsMessageWizard";
import { trackTalkToUs } from "./talkToUsAnalytics";
import { getTalkToUsConfig, WHATSAPP_GREETING } from "./talkToUsConfig";
import { buildTelUrl, buildWhatsAppUrl } from "./talkToUsLinks";
import type { TalkToUsReceipt } from "./talkToUsSubmit";
import { emptyTalkToUs, type TalkToUsValues } from "./talkToUsValidation";

const OWNER_NAME = "Haftamu Desta";
const OWNER_FIRST_NAME = "Haftamu";

type PopupView = "options" | "message" | "sent";

interface SentState extends TalkToUsReceipt {
  email: string;
}

interface OptionRowProps {
  icon: ReactNode;
  title: string;
  description: string;
  href?: string;
  external?: boolean;
  onClick?: () => void;
}

interface MoreLink {
  id: string;
  label: string;
  icon: ReactNode;
  open: () => void;
}

const cream =
  "color-mix(in srgb, var(--color-light-yellow) 14%, var(--color-white))";
const creamBorder =
  "color-mix(in srgb, var(--color-light-yellow) 40%, var(--color-white))";

const visuallyHiddenSx = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
} as const;

const VIEW_COPY: Record<PopupView, { title: string; description: string }> = {
  options: {
    title: "Talk to Me",
    description: `How do you want to connect with ${OWNER_FIRST_NAME}?`,
  },
  message: {
    title: "Send a message",
    description: "Tell me what you need and I will reply by email.",
  },
  sent: {
    title: "Message sent",
    description: "Thank you for getting in touch.",
  },
};

const MORE_LINKS: MoreLink[] = [
  {
    id: "work-with-me",
    label: "Work With Me",
    icon: <Rocket size={16} aria-hidden="true" />,
    open: () => openWorkWithMe(),
  },
  {
    id: "quick-wins",
    label: "Get Quick Wins",
    icon: <Zap size={16} aria-hidden="true" />,
    open: openGetQuickWins as () => void,
  },
];

function OptionRow({
  icon,
  title,
  description,
  href,
  external,
  onClick,
}: OptionRowProps) {
  const rowSx = {
    display: "flex",
    alignItems: "center",
    gap: 1.5,
    width: "100%",
    p: 1.5,
    textAlign: "left",
    bgcolor: "var(--color-white)",
    border: 1,
    borderColor: creamBorder,
    borderRadius: 1,
    transition: "background-color 0.2s ease, border-color 0.2s ease",
    "&:hover, &:focus-visible": {
      bgcolor: cream,
      borderColor: "var(--color-light-yellow)",
    },
  } as const;

  const content = (
    <>
      <Box
        aria-hidden="true"
        sx={{
          display: "grid",
          placeItems: "center",
          width: 36,
          height: 36,
          flexShrink: 0,
          borderRadius: 1,
          bgcolor: cream,
          color: "#111318",
        }}
      >
        {icon}
      </Box>

      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography
          component="span"
          sx={{
            display: "block",
            fontWeight: 800,
            fontSize: "0.9375rem",
            color: "#111318",
          }}
        >
          {title}
        </Typography>
        <Typography
          component="span"
          sx={{
            display: "block",
            fontSize: "0.8125rem",
            color: "#30343B",
            lineHeight: 1.4,
          }}
        >
          {description}
        </Typography>
      </Box>

      <Box aria-hidden="true" sx={{ color: "#30343B", display: "flex" }}>
        <ArrowRight size={18} />
      </Box>
    </>
  );

  if (href) {
    return (
      <ButtonBase
        component="a"
        href={href}
        onClick={onClick}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        sx={rowSx}
      >
        {content}
      </ButtonBase>
    );
  }

  return (
    <ButtonBase type="button" onClick={onClick} sx={rowSx}>
      {content}
    </ButtonBase>
  );
}

export function TalkToUsLauncher() {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<PopupView>("options");
  const [draft, setDraft] = useState<TalkToUsValues>(emptyTalkToUs);
  const [sent, setSent] = useState<SentState | null>(null);

  const { whatsappNumber, phoneNumber } = getTalkToUsConfig();
  const whatsappUrl = buildWhatsAppUrl(whatsappNumber, WHATSAPP_GREETING);
  const telUrl = buildTelUrl(phoneNumber);
  const copy = VIEW_COPY[view];

  function handleOpen(): void {
    setOpen(true);
    trackTalkToUs("talk_to_us.opened");
  }

  function handleClose(): void {
    if (!open) return;

    trackTalkToUs("talk_to_us.closed", { lastView: view });
    setOpen(false);
  }

  function handleExited(): void {
    setView("options");
  }

  function handleMessageSelected(): void {
    trackTalkToUs("talk_to_us.message_selected");
    setView("message");
  }

  function handleSent(receipt: TalkToUsReceipt): void {
    setSent({ ...receipt, email: draft.email.trim() });
    setDraft(emptyTalkToUs);
    setView("sent");
  }

  function handleMoreLink(link: MoreLink): void {
    handleClose();
    link.open();
  }

  return (
    <>
      <ButtonBase
        type="button"
        onClick={handleOpen}
        aria-label="Talk to Me"
        aria-haspopup="dialog"
        aria-expanded={open}
        sx={{
          position: "fixed",
          right: { xs: 16, md: 24 },
          bottom: { xs: 16, md: 24 },
          zIndex: 1200,
          display: "flex",
          alignItems: "center",
          height: 56,
          minWidth: 56,
          px: "16px",
          borderRadius: "28px",
          bgcolor: "var(--color-light-yellow)",
          color: "#111318",
          boxShadow: "0 10px 25px rgba(15, 23, 42, 0.22)",
          overflow: "hidden",
          transition: "background-color 0.2s ease, box-shadow 0.2s ease",
          "& .talk-launcher__label": {
            maxWidth: 0,
            ml: 0,
            opacity: 0,
            overflow: "hidden",
            whiteSpace: "nowrap",
            fontSize: "0.9375rem",
            fontWeight: 800,
            transition:
              "max-width 0.3s ease, margin-left 0.3s ease, opacity 0.2s ease",
          },
          "&:hover, &:focus-visible": {
            bgcolor: "var(--color-dark-yellow)",
            boxShadow: "0 14px 32px rgba(15, 23, 42, 0.28)",
            "& .talk-launcher__label": {
              maxWidth: 120,
              ml: 1.25,
              opacity: 1,
            },
          },
          "&.Mui-focusVisible": {
            outline: "3px solid #111318",
            outlineOffset: 3,
          },
          "@media (prefers-reduced-motion: reduce)": {
            transition: "none",
            "& .talk-launcher__label": { transition: "none" },
          },
        }}
      >
        <MessageCircle size={24} aria-hidden="true" />

        <Box
          component="span"
          className="talk-launcher__label"
          aria-hidden="true"
        >
          Talk to Me
        </Box>
      </ButtonBase>

      <Dialog
        open={open}
        onClose={handleClose}
        aria-labelledby="talk-to-us-popup-title"
        slotProps={{
          paper: {
            sx: {
              display: "flex",
              flexDirection: "column",
              width: 440,
              maxWidth: "calc(100vw - 32px)",
              maxHeight: "calc(100dvh - 32px)",
              m: 2,
              bgcolor: "var(--color-white)",
              border: 6,
              borderColor: creamBorder,
              borderRadius: 4,
              boxShadow: "0 24px 60px rgba(15, 23, 42, 0.3)",
              overflow: "hidden",
            },
          },
          transition: { onExited: handleExited },
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
            px: 2,
            py: 1.5,
            bgcolor: cream,
            borderBottom: 1,
            borderColor: creamBorder,
          }}
        >
          <Typography
            component="p"
            sx={{
              fontSize: "0.8125rem",
              fontWeight: 800,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "#111318",
            }}
          >
            {OWNER_NAME}
          </Typography>

          <IconButton
            aria-label="Close Talk to Me"
            size="small"
            onClick={handleClose}
            sx={{
              border: 1,
              borderColor: creamBorder,
              borderRadius: 0.5,
              bgcolor: "var(--color-white)",
              color: "#111318",
            }}
          >
            <X size={16} aria-hidden="true" />
          </IconButton>
        </Box>

        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: 2,
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            p: 2,
          }}
        >
          {view === "message" ? (
            <Typography
              id="talk-to-us-popup-title"
              component="h2"
              sx={visuallyHiddenSx}
            >
              {copy.title}
            </Typography>
          ) : (
            <Box>
              <Typography
                id="talk-to-us-popup-title"
                component="h2"
                sx={{
                  fontSize: "1.375rem",
                  fontWeight: 800,
                  lineHeight: 1.2,
                  color: "#111318",
                }}
              >
                {copy.title}
              </Typography>
              <Typography
                component="p"
                variant="body2"
                sx={{ color: "#30343B", mt: 0.5 }}
              >
                {copy.description}
              </Typography>
            </Box>
          )}

          {view === "options" && (
            <>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
                <OptionRow
                  icon={<MessageSquare size={18} />}
                  title="Message Me"
                  description="Send a question or project inquiry."
                  onClick={handleMessageSelected}
                />

                {telUrl && (
                  <OptionRow
                    icon={<Phone size={18} />}
                    title="Call Me"
                    description="Request a call or call directly."
                    href={telUrl}
                    onClick={() => trackTalkToUs("talk_to_us.call_clicked")}
                  />
                )}

                {whatsappUrl && (
                  <OptionRow
                    icon={<MessageCircle size={18} />}
                    title="WhatsApp"
                    description="Start a WhatsApp conversation."
                    href={whatsappUrl}
                    external
                    onClick={() => trackTalkToUs("talk_to_us.whatsapp_clicked")}
                  />
                )}
              </Box>

              <Box>
                <Typography
                  component="h3"
                  sx={{
                    fontSize: "0.75rem",
                    fontWeight: 800,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    color: "#30343B",
                    mb: 1,
                  }}
                >
                  Quick Links
                </Typography>

                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    gap: 1.25,
                  }}
                >
                  {MORE_LINKS.map((link) => (
                    <ButtonBase
                      key={link.id}
                      type="button"
                      onClick={() => handleMoreLink(link)}
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "flex-start",
                        gap: 1,
                        px: 1.5,
                        py: 1.25,
                        bgcolor: "var(--color-white)",
                        border: 1,
                        borderColor: creamBorder,
                        borderRadius: 1,
                        fontSize: "0.8125rem",
                        fontWeight: 700,
                        color: "#111318",
                        "&:hover, &:focus-visible": {
                          bgcolor: cream,
                          borderColor: "var(--color-light-yellow)",
                        },
                      }}
                    >
                      {link.icon}
                      {link.label}
                    </ButtonBase>
                  ))}
                </Box>
              </Box>
            </>
          )}

          {view === "message" && (
            <TalkToUsMessageWizard
              values={draft}
              onChange={setDraft}
              onBack={() => setView("options")}
              onSent={handleSent}
            />
          )}

          {view === "sent" && sent && (
            <Box sx={{ textAlign: "center", py: 1 }}>
              <Box
                aria-hidden="true"
                sx={{ color: "var(--color-dark-yellow)", mb: 1 }}
              >
                <CircleCheck size={44} />
              </Box>

              <Typography variant="body1" gutterBottom>
                {sent.email
                  ? `I will reply to ${sent.email}.`
                  : "I will reply as soon as I can."}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Your reference: <strong>{sent.reference}</strong>
              </Typography>

              <Button
                type="button"
                variant="contained"
                onClick={handleClose}
                sx={{ mt: 2.5, textTransform: "none", fontWeight: 800 }}
                className="rounded-lg bg-dark-yellow! px-6 py-2 text-black! hover:bg-light-yellow!"
              >
                Done
              </Button>
            </Box>
          )}
        </Box>
      </Dialog>
    </>
  );
}
