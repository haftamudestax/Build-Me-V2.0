import { randomUUID } from 'node:crypto';
import { AssistantError } from '../errors';

export type MessageRole = 'user' | 'assistant';

export interface Message {
  id: string;
  conversationId: string;
  role: MessageRole;
  content: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  userId: string;
  startedAt: string;
  lastActiveAt: number;
  status: 'active' | 'closed';
  messages: Message[];
}

export interface ConversationManagerOptions {
  /** Idle time before a conversation is discarded. Default 30 minutes. */
  ttlMs?: number;
  /** Upper bound on conversations held in memory. */
  maxConversations?: number;
  /** Upper bound on stored messages per conversation. */
  maxMessagesPerConversation?: number;
  now?: () => number;
}

/**
 * In-memory conversation store. Every read and write is checked against the
 * owning userId, so one visitor can never read or write another's history.
 *
 * Replace with a database table when conversations need to survive restarts
 * or run on more than one instance.
 */
export class ConversationManager {
  private readonly conversations = new Map<string, Conversation>();
  private readonly ttlMs: number;
  private readonly maxConversations: number;
  private readonly maxMessages: number;
  private readonly now: () => number;

  constructor(opts: ConversationManagerOptions = {}) {
    this.ttlMs = opts.ttlMs ?? 30 * 60_000;
    this.maxConversations = opts.maxConversations ?? 10_000;
    this.maxMessages = opts.maxMessagesPerConversation ?? 200;
    this.now = opts.now ?? Date.now;
  }

  /**
   * Returns the caller's existing conversation when requestedId matches one
   * they own. Otherwise starts a new conversation. A requestedId that belongs
   * to someone else, or doesn't exist, is never adopted.
   */
  getOrStart(userId: string, requestedId?: string): Conversation {
    this.evictExpired();

    if (requestedId) {
      const existing = this.conversations.get(requestedId);
      if (existing && existing.userId === userId) {
        existing.lastActiveAt = this.now();
        return existing;
      }
    }

    while (this.conversations.size >= this.maxConversations) {
      const oldest = this.conversations.keys().next().value;
      if (oldest === undefined) break;
      this.conversations.delete(oldest);
    }

    const nowMs = this.now();
    const conversation: Conversation = {
      id: randomUUID(),
      userId,
      startedAt: new Date(nowMs).toISOString(),
      lastActiveAt: nowMs,
      status: 'active',
      messages: [],
    };
    this.conversations.set(conversation.id, conversation);
    return conversation;
  }

  /** Throws CONVERSATION_NOT_FOUND for missing AND not-owned, so IDs can't be probed. */
  get(userId: string, conversationId: string): Conversation {
    this.evictExpired();
    const conversation = this.conversations.get(conversationId);
    if (!conversation || conversation.userId !== userId) {
      throw new AssistantError('CONVERSATION_NOT_FOUND');
    }
    return conversation;
  }

  append(userId: string, conversationId: string, role: MessageRole, content: string): Message {
    const conversation = this.get(userId, conversationId);
    const nowMs = this.now();
    const message: Message = {
      id: randomUUID(),
      conversationId,
      role,
      content,
      createdAt: new Date(nowMs).toISOString(),
    };

    conversation.messages.push(message);
    if (conversation.messages.length > this.maxMessages) {
      conversation.messages.splice(0, conversation.messages.length - this.maxMessages);
    }
    conversation.lastActiveAt = nowMs;
    return message;
  }

  private evictExpired(): void {
    const cutoff = this.now() - this.ttlMs;
    for (const [id, conversation] of this.conversations) {
      if (conversation.lastActiveAt < cutoff) {
        this.conversations.delete(id);
      }
    }
  }
}
