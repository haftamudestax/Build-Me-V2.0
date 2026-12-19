
/** Contact details come from environment variables, not hard-coded values. */
export interface TalkToUsConfig {
  /** Digits with country code. Empty hides WhatsApp. */
  whatsappNumber: string;

  /** Any readable phone number format. Empty hides Call. */
  phoneNumber: string;

  /** URL that accepts the message form. Empty disables message submission. */
  messageEndpoint: string;
}

function readEnv(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Read explicitly referenced Vite environment variables. */
export function getTalkToUsConfig(): TalkToUsConfig {
  return {
    whatsappNumber: readEnv(import.meta.env.VITE_TALK_TO_US_WHATSAPP),
    phoneNumber: readEnv(import.meta.env.VITE_TALK_TO_US_PHONE),
    messageEndpoint: readEnv(
      import.meta.env.VITE_TALK_TO_US_MESSAGE_ENDPOINT,
    ),
  };
}

export const WHATSAPP_GREETING =
  "Hello, I found you on your website and would like to talk about my technology.";
