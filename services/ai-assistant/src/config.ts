export interface AssistantConfig {
  port: number;
  serviceToken: string;
  assistantName: string;
  llm: {
    apiKey?: string;
    model: string;
    timeoutMs: number;
    maxTokens: number;
  };
}

/**
 * Reads and validates environment config. Fails fast at startup so a
 * misconfigured service never starts accepting traffic.
 *
 * The LLM key is optional on purpose: without it the service still starts
 * and answers with a clean 503, so the rest of the system can be tested.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AssistantConfig {
  const serviceToken = env.AI_ASSISTANT_SERVICE_TOKEN ?? '';
  if (serviceToken.length < 32) {
    throw new Error('ASSISTANT_SERVICE_TOKEN must be set and at least 32 characters long');
  }

  const port = Number(env.AI_ASSISTANT_PORT ?? 4100);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('AI_ASSISTANT_PORT must be an integer between 1 and 65535');
  }

  return {
    port,
    serviceToken,
    assistantName: env.ASSISTANT_NAME?.trim() || 'Ownership Assistant',
    llm: {
      apiKey: env.LLM_API_KEY || undefined,
      model: env.LLM_MODEL || 'openrouter/free',
      timeoutMs: Number(env.LLM_TIMEOUT_MS ?? 20_000),
      maxTokens: Number(env.LLM_MAX_TOKENS ?? 800),
    },
  };
}
