import 'dotenv/config';
import { loadConfig } from './config';
import { createApp } from './app';
import { ConversationManager } from './conversation/conversationManager';
import { createPersona } from './identity/assistantPersona';
import { getOwnershipContext } from './ownership/ownershipSupportService';
import { OpenRouterProvider, UnconfiguredProvider, type LlmProvider } from './providers/llmClient';
import { createRateLimiter } from './middleware/rateLimiter';
import 'dotenv/config';

const config = loadConfig();

const llm: LlmProvider = config.llm.apiKey
  ? new OpenRouterProvider({
      apiKey: config.llm.apiKey,
      model: config.llm.model,
      timeoutMs: config.llm.timeoutMs,
      maxTokens: config.llm.maxTokens,
    })
  : new UnconfiguredProvider();

if (!config.llm.apiKey) {
  console.warn('[ai-assistant] LLM_API_KEY is not set. The assistant will return 503 until it is.');
}

const app = createApp({
  serviceToken: config.serviceToken,
  llm,
  conversations: new ConversationManager(),
  persona: createPersona(config.assistantName),
  loadOwnership: getOwnershipContext,
  rateLimiter: createRateLimiter({ windowMs: 60_000, max: 20 }),
});

// Bind to localhost only. services/api reaches this service on the internal network.
app.listen(config.port, '127.0.0.1', () => {
  console.log(`AI Assistant service running on http://127.0.0.1:${config.port}`);
});
