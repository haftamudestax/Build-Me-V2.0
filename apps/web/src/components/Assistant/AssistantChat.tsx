import { useState, type FormEvent, type KeyboardEvent } from "react";
import {
  Alert,
  Button,
  Chip,
  CircularProgress,
  Stack,
  TextField,
  Typography,
  Box,
} from "@mui/material";
import {
  ASSISTANT_NAME,
  ASSISTANT_SUGGESTIONS,
  ASSISTANT_MESSAGE_MAX_LENGTH,
} from "../../config/assistant";
import { useAssistantChat } from "../../hooks/useAssistantChat/useAssistantChat";

/**
 * Chat panel for the ownership assistant. Model output is rendered as text
 * only, so it can't inject HTML.
 */
export function AssistantChat() {
  const { messages, pending, notice, retryAfterSec, send, reset } =
    useAssistantChat();
  const [draft, setDraft] = useState("");

  const remaining = ASSISTANT_MESSAGE_MAX_LENGTH - draft.length;

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    const text = draft.trim();
    if (!text || pending) return;
    setDraft("");
    await send(text);
  };

  // Enter sends, Shift+Enter inserts a newline.
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submit();
    }
  };

  return (
    <Stack
      component="section"
      aria-labelledby="assistant-heading"
      spacing={2}
      sx={{ p: 2 }}
    >
      <Stack
        direction="row"
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
        }}
      >
        <Typography id="assistant-heading" variant="h6" component="h2">
          {ASSISTANT_NAME}
        </Typography>
        {messages.length > 0 && (
          <Button size="small" onClick={reset} disabled={pending}>
            New conversation
          </Button>
        )}
      </Stack>

      <Typography variant="body2" color="text.secondary">
        Ask about technology ownership. This assistant gives guidance only and
        can't change your records.
      </Typography>

      <Stack
        role="log"
        aria-live="polite"
        spacing={1.5}
        sx={{ minHeight: 160 }}
      >
        {messages.length === 0 && (
          <Stack
            direction="row"
            sx={{
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
            }}
          >
            {ASSISTANT_SUGGESTIONS.map((suggestion) => (
              <Chip
                key={suggestion}
                label={suggestion}
                variant="outlined"
                onClick={() => void send(suggestion)}
                disabled={pending}
              />
            ))}
          </Stack>
        )}

        {messages.map((message) => (
          <Box
            key={message.id}
            sx={{
              alignSelf: message.role === "user" ? "flex-end" : "flex-start",
              maxWidth: "85%",
              px: 1.5,
              py: 1,
              borderRadius: 2,
              bgcolor: message.role === "user" ? "grey.900" : "grey.100",
              color: message.role === "user" ? "common.white" : "text.primary",
            }}
          >
            <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>
              {message.content}
            </Typography>
          </Box>
        ))}

        {pending && (
          <Stack
            direction="row"
            sx={{
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
            }}
          >
            <CircularProgress size={14} />
            <Typography variant="body2" color="text.secondary">
              {ASSISTANT_NAME} is typing…
            </Typography>
          </Stack>
        )}
      </Stack>

      {notice && (
        <Alert severity="warning">
          {notice}
          {retryAfterSec !== null && ` (retry in about ${retryAfterSec}s)`}
        </Alert>
      )}

      <Stack component="form" onSubmit={submit} spacing={1}>
        <TextField
          label="Your question"
          multiline
          minRows={2}
          maxRows={6}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          disabled={pending}
          slotProps={{ htmlInput: { maxLength: ASSISTANT_MESSAGE_MAX_LENGTH } }}
          fullWidth
        />
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
          }}
        >
          <Typography
            variant="caption"
            color={remaining < 200 ? "warning.main" : "text.secondary"}
          >
            {remaining} characters left
          </Typography>
          <Button
            type="submit"
            variant="contained"
            disabled={pending || draft.trim().length === 0}
          >
            Send
          </Button>
        </Stack>
      </Stack>
    </Stack>
  );
}

export default AssistantChat;
