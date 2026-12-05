/**
 * Wraps the LLM provider. Everything else depends on the LlmProvider
 * interface, so swapping providers or adding a fallback only touches this file.
 */
import { AssistantError } from '../errors';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LlmRequest {
  messages: ChatMessage[];
}

export interface LlmResponse {
  content: string;
}

export interface LlmProvider {
  complete(request: LlmRequest): Promise<LlmResponse>;
}

export interface OpenRouterOptions {
  apiKey: string;
  model: string;
  timeoutMs: number;
  maxTokens: number;
}

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

export class OpenRouterProvider implements LlmProvider {
  constructor(private readonly opts: OpenRouterOptions) {}

  async complete({ messages }: LlmRequest): Promise<LlmResponse> {
    let response: Awaited<ReturnType<typeof fetch>>;

    try {
      response = await fetch(OPENROUTER_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.opts.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.opts.model,
          messages,
          max_tokens: this.opts.maxTokens,
        }),
        signal: AbortSignal.timeout(this.opts.timeoutMs),
      });
    } catch (err) {
      const name = err instanceof Error ? err.name : 'unknown';
      if (name === 'TimeoutError' || name === 'AbortError') {
        throw new AssistantError('LLM_TIMEOUT', `after ${this.opts.timeoutMs}ms`);
      }
      throw new AssistantError('LLM_UNAVAILABLE', `network error: ${name}`);
    }

    if (response.status === 429) {
      throw new AssistantError('LLM_RATE_LIMITED');
    }
    if (!response.ok) {
      throw new AssistantError('LLM_UNAVAILABLE', `provider HTTP ${response.status}`);
    }

    let data: unknown;
    try {
      data = await response.json();
    } catch {
      throw new AssistantError('LLM_BAD_RESPONSE', 'invalid JSON from provider');
    }

    const content = (data as { choices?: Array<{ message?: { content?: unknown } }> })
      ?.choices?.[0]?.message?.content;

    if (typeof content !== 'string' || content.trim().length === 0) {
      throw new AssistantError('LLM_BAD_RESPONSE', 'empty completion');
    }

    return { content: content.trim() };
  }
}

/**
 * Used when no API key is configured. Fails closed with a known error code
 * so the service still starts and health checks still pass.
 */
export class UnconfiguredProvider implements LlmProvider {
  async complete(): Promise<LlmResponse> {
    throw new AssistantError('LLM_NOT_CONFIGURED');
  }
}
