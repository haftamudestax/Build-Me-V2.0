import { useCallback, useRef, useState } from "react";
import {
  AssistantRequestError,
  sendAssistantMessage,
} from "../../services/assistantApi";
import { ASSISTANT_MESSAGE_MAX_LENGTH } from "../../config/assistant";

export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  error?: boolean;
}

let nextId = 0;
const newId = () => `m-${++nextId}`;

/**
 * Owns the chat state: message list, conversation ID, pending flag, and error.
 * Failed sends are kept in the list as error entries, so the visitor can see
 * what went wrong and retry. A failed send is not added to the server-side
 * history, so the conversation stays consistent.
 */
export function useAssistantChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [retryAfterSec, setRetryAfterSec] = useState<number | null>(null);

  // Guards against a second send while one is in flight, including double-clicks.
  const inFlight = useRef(false);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();

      if (!text || inFlight.current) return;
      if (text.length > ASSISTANT_MESSAGE_MAX_LENGTH) {
        setNotice(`Please keep messages under ${ASSISTANT_MESSAGE_MAX_LENGTH} characters.`);
        return;
      }

      inFlight.current = true;
      setPending(true);
      setNotice(null);
      setRetryAfterSec(null);
      setMessages((prev) => [...prev, { id: newId(), role: "user", content: text }]);

      try {
        const result = await sendAssistantMessage(text, conversationId);
        setConversationId(result.conversationId);
        setMessages((prev) => [
          ...prev,
          { id: newId(), role: "assistant", content: result.reply },
        ]);
      } catch (error) {
        const message =
          error instanceof AssistantRequestError
            ? error.message
            : "Something went wrong. Please try again.";

        if (error instanceof AssistantRequestError && error.kind === "rate_limited") {
          setRetryAfterSec(error.retryAfterSec ?? null);
        }

        // An expired conversation is dropped, so the next send starts a fresh one.
        if (error instanceof AssistantRequestError && error.kind === "expired") {
          setConversationId(undefined);
        }

        setNotice(message);
      } finally {
        inFlight.current = false;
        setPending(false);
      }
    },
    [conversationId],
  );

  const reset = useCallback(() => {
    setMessages([]);
    setConversationId(undefined);
    setNotice(null);
    setRetryAfterSec(null);
  }, []);

  return { messages, pending, notice, retryAfterSec, send, reset };
}
