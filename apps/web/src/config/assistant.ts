/**
 * Display settings for the ownership assistant. The name is set per
 * environment so it can change without a code change. It must match
 * ASSISTANT_NAME in services/ai-assistant so the UI and the model agree.
 */
export const ASSISTANT_NAME: string =
  import.meta.env.VITE_ASSISTANT_NAME?.trim() || "Ownership Assistant";

/** Must match ASSISTANT_MESSAGE_MAX_LENGTH in services/api. */
export const ASSISTANT_MESSAGE_MAX_LENGTH = 4000;

export const ASSISTANT_SUGGESTIONS: readonly string[] = [
  "What does technology ownership mean?",
  "How do I start an ownership audit?",
  "What should I check before transferring ownership?",
];
