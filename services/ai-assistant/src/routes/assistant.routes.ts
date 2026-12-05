import { Router, type RequestHandler } from 'express';
import type { ConversationManager } from '../conversation/conversationManager';
import { buildContext } from '../conversation/contextBuilder';
import type { LlmProvider } from '../providers/llmClient';
import type { AssistantPersona } from '../identity/assistantPersona';
import type { OwnershipLoader } from '../ownership/ownershipSupportService';
import { userIdOf } from '../middleware/serviceAuth';
import {inputSanitizer} from "../middleware/inputSanitizer"


export interface AssistantRouteDeps {
  llm: LlmProvider;
  conversations: ConversationManager;
  persona: AssistantPersona;
  loadOwnership: OwnershipLoader;
  rateLimiter: RequestHandler;
}

const MAX_CONVERSATION_ID_LENGTH = 64;

export function createAssistantRouter(deps: AssistantRouteDeps): Router {
  const router = Router();

  /**
   * POST /message
   * Body: { message: string, conversationId?: string }
   * Returns: { conversationId, reply }
   *
   * Turns are saved only after the model replies. A failed call leaves no
   * half-finished turn in the history.
   */
  router.post('/message', deps.rateLimiter, inputSanitizer, async (req, res, next) => {
    try {
      const userId = userIdOf(res);
      const message = res.locals.message as string;

      const rawId = req.body?.conversationId;
      if (
        rawId !== undefined &&
        (typeof rawId !== 'string' || rawId.length === 0 || rawId.length > MAX_CONVERSATION_ID_LENGTH)
      ) {
        res.status(400).json({ error: 'conversationId is invalid' });
        return;
      }

      const conversation = deps.conversations.getOrStart(userId, rawId as string | undefined);

      const ownership = await deps.loadOwnership(userId);
      if (ownership.userId !== userId) {
        // Defensive: a loader bug must never leak another user's data.
        throw new Error('ownership loader returned data for a different user');
      }

      const messages = buildContext({
        persona: deps.persona,
        history: conversation.messages,
        userMessage: message,
        ownership,
      });

      const { content } = await deps.llm.complete({ messages });

      deps.conversations.append(userId, conversation.id, 'user', message);
      deps.conversations.append(userId, conversation.id, 'assistant', content);

      res.status(200).json({ conversationId: conversation.id, reply: content });
    } catch (err) {
      next(err);
    }
  });

  /**
   * GET /session/:conversationId
   * Returns the caller's own conversation. Other users' IDs return 404.
   */
  router.get('/session/:conversationId', (req, res, next) => {
    try {
      const userId = userIdOf(res);
      const conversation = deps.conversations.get(userId, req.params.conversationId);
      res.status(200).json({
        conversationId: conversation.id,
        status: conversation.status,
        messages: conversation.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          createdAt: m.createdAt,
        })),
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
