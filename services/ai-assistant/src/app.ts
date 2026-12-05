import express, { type Express } from 'express';
import { errorHandler } from './middleware/errorHandler';
import { createServiceAuth } from './middleware/serviceAuth';
import { createAssistantRouter, type AssistantRouteDeps } from './routes/assistant.routes';

export interface AppDeps extends AssistantRouteDeps {
  serviceToken: string;
}

export function createApp(deps: AppDeps): Express {
  const app = express();

  app.disable('x-powered-by');

  // No CORS. This service is called server-to-server by services/api only,
  // never from a browser.
  app.use(express.json({ limit: '16kb' }));

  app.get('/', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'ai-assistant' });
  });

  app.use('/api/assistant', createServiceAuth(deps.serviceToken), createAssistantRouter(deps));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  app.use(errorHandler);

  return app;
}
