import { Hono } from 'hono';
import { GenerateRequestSchema } from '@kine/shared';
import type { ServerConfig } from '../config.js';
import { generateStoryboardWithFailover } from '../lib/llm-router.js';

export function createGenerateRouter(config: ServerConfig): Hono {
  const router = new Hono();

  router.post('/', async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = GenerateRequestSchema.safeParse(body);

    if (!parsed.success) {
      return c.json(
        {
          error: 'Invalid generation request',
          details: parsed.error.flatten().fieldErrors,
        },
        400
      );
    }

    try {
      const result = await generateStoryboardWithFailover(parsed.data, config);
      return c.json(result, 200);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Storyboard generation failed';
      return c.json({ error: message }, 502);
    }
  });

  return router;
}
