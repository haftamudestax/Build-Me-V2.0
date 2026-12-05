import { useEffect, useId, useRef, useState } from "react";
import { Fab, IconButton, Paper, Stack, Typography } from "@mui/material";
import ChatIcon from "@mui/icons-material/Chat";
import CloseIcon from "@mui/icons-material/Close";
import { ASSISTANT_NAME } from "../../config/assistant";
import { AssistantChat } from "./AssistantChat";

/**
 * Floating launcher for the ownership assistant. The button opens a popup
 * panel that holds the chat.
 *
 * The panel stays mounted while closed (hidden with display: none), so the
 * conversation survives closing and reopening. Escape closes it and returns
 * focus to the button.
 */
export function FloatingAssistant() {
  const [open, setOpen] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        launcherRef.current?.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // if (!featureFlags.assistant) {
  //   return null;
  // }

  const close = () => {
    setOpen(false);
    launcherRef.current?.focus();
  };

  return (
    <>
      <Paper
        id={panelId}
        role="dialog"
        aria-label={ASSISTANT_NAME}
        elevation={8}
        sx={{
          position: "fixed",
          bottom: 96,
          left: 16,
          zIndex: 1200,
          width: "min(24rem, calc(100vw - 2rem))",
          maxHeight: "70vh",
          display: open ? "flex" : "none",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            justifyContent: "space-between",
            px: 2,
            pt: 2,
          }}
        >
          <Typography variant="subtitle2" color="text.secondary">
            {ASSISTANT_NAME}
          </Typography>
          <IconButton aria-label="Close assistant" onClick={close} size="small">
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>
        <Stack sx={{ overflowY: "auto" }}>
          <AssistantChat />
        </Stack>
      </Paper>

      <Fab
        ref={launcherRef}
        variant="extended"
        color="primary"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        sx={{ position: "fixed", bottom: 24, left: 16, zIndex: 1200 }}
      >
        <ChatIcon sx={{ mr: 1 }} />
        {open ? "Close" : `Ask ${ASSISTANT_NAME}`}
      </Fab>
    </>
  );
}

export default FloatingAssistant;
