import { Hono } from 'hono';
import { TEMPLATE_CATALOG, getCatalogItemBySlug } from '@kine/shared';
import type { ServerConfig } from '../config.js';

const startedAt = Date.now();

export function createHealthAndCatalogRouter(config: ServerConfig): Hono {
  const router = new Hono();

  router.get('/health', (c) => {
    return c.json({
      status: 'ok',
      service: 'kine-api',
      uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
      primaryProvider: config.primaryLlmProvider,
      providersConfigured: {
        gemini: Boolean(config.geminiApiKey),
        groq: Boolean(config.groqApiKey),
      },
      paymentsMode: config.demoPaymentsMode ? 'demo' : 'live',
      templatesCount: TEMPLATE_CATALOG.length,
    });
  });

  router.get('/catalog', (c) => {
    return c.json({ templates: TEMPLATE_CATALOG });
  });

  router.get('/catalog/:slug', (c) => {
    const item = getCatalogItemBySlug(c.req.param('slug'));
    if (!item) {
      return c.json({ error: 'Template not found' }, 404);
    }
    return c.json({ template: item });
  });

  return router;
}
