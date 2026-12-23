import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { loadConfig } from './config.js';
import { createGenerateRouter } from './routes/generate.js';
import { createHealthAndCatalogRouter } from './routes/health.js';
import { createMediaRouter } from './routes/media.js';
import { createPaymentsRouter } from './routes/payments.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const config = loadConfig();
const app = new Hono();

// Lightweight in-memory sliding-window rate limiter for /api/generate
const rateMap = new Map<string, { count: number; resetAt: number }>();

app.use('/api/*', cors());

app.use('/api/generate', async (c, next) => {
  const ip =
    c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
    c.req.header('x-real-ip') ||
    'local';
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || entry.resetAt < now) {
    rateMap.set(ip, { count: 1, resetAt: now + 60_000 });
  } else if (entry.count >= 25) {
    return c.json({ error: 'Rate limit exceeded. Please wait a minute and try again.' }, 429);
  } else {
    entry.count += 1;
  }
  await next();
});

app.route('/api', createHealthAndCatalogRouter(config));
app.route('/api/generate', createGenerateRouter(config));
app.route('/api/media', createMediaRouter(config));
app.route('/api/payments', createPaymentsRouter(config));

// Serve built Vite SPA in production / Docker / Render / Cloud Run
const webDistDir = path.resolve(__dirname, '../../web/dist');
if (fs.existsSync(webDistDir)) {
  const relativeRoot = path.relative(process.cwd(), webDistDir) || '.';
  app.use('/assets/*', serveStatic({ root: relativeRoot }));
  app.use('/favicon.svg', serveStatic({ root: relativeRoot }));

  app.get('*', (c) => {
    const indexPath = path.join(webDistDir, 'index.html');
    const html = fs.readFileSync(indexPath, 'utf-8');
    return c.html(html);
  });
}

console.log(
  `[kine-api] listening on http://0.0.0.0:${config.port} (primary=${config.primaryLlmProvider}, gemini=${Boolean(config.geminiApiKey)}, groq=${Boolean(config.groqApiKey)}, demoPayments=${config.demoPaymentsMode})`
);

serve({
  fetch: app.fetch,
  port: config.port,
  hostname: '0.0.0.0',
});
