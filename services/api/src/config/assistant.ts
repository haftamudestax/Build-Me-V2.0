export interface AssistantApiConfig {
  enabled: boolean;
  baseUrl: string;
  serviceToken: string;
  timeoutMs: number;
}

/**
 * Reads assistant settings from the environment.
 *
 * ASSISTANT_ENABLED is the go-live switch. It defaults to off, so the route
 * returns 503 until it is explicitly set to "true".
 *
 * ASSISTANT_TIMEOUT_MS must be longer than the ai-assistant's own LLM timeout
 * (default 20s) so the inner timeout fires first and gives a clearer error.
 */
export function getAssistantConfig(env: NodeJS.ProcessEnv = process.env): AssistantApiConfig {
  const timeoutMs = Number(env.ASSISTANT_TIMEOUT_MS ?? 25_000);

  return {
    enabled: env.ASSISTANT_ENABLED === "true",
    baseUrl: (env.AI_ASSISTANT_URL ?? "").replace(/\/+$/, ""),
    serviceToken: env.AI_ASSISTANT_SERVICE_TOKEN ?? "",
    timeoutMs: Number.isInteger(timeoutMs) && timeoutMs > 0 ? timeoutMs : 25_000,
  };
}
