import { Hono } from 'hono';
import { VoiceNameSchema } from '@kine/shared';
import { z } from 'zod';
import type { ServerConfig } from '../config.js';
import { mediaCache } from '../lib/media-cache.js';
import { resolveVisualForScene, synthesizeNeuralVoiceover } from '../lib/media-engine.js';

const ALLOWED_IMAGE_HOSTS = new Set([
  'upload.wikimedia.org',
  'thumb.wikimedia.org',
  'commons.wikimedia.org',
  'live.staticflickr.com',
  'images.unsplash.com',
  'image.pollinations.ai',
  'images.pexels.com',
  'cdn.pixabay.com',
  'fal.media',
  'v3.fal.media',
]);

function isAllowedImageHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (ALLOWED_IMAGE_HOSTS.has(lower)) return true;
  if (
    lower.endsWith('.staticflickr.com') ||
    lower.endsWith('.wikimedia.org') ||
    lower.endsWith('.fal.media')
  ) {
    return true;
  }
  return false;
}

const TtsBodySchema = z.object({
  text: z.string().trim().min(2).max(500),
  voiceName: VoiceNameSchema.optional().default('Kore'),
});

const ImageSearchSchema = z.object({
  query: z.string().trim().min(2).max(160),
});

export function createMediaRouter(config: ServerConfig): Hono {
  const router = new Hono();

  // Stream cached Neural TTS WAV audio (same-origin, zero CORS issues for WebCodecs MP4 export)
  router.get('/audio/:file', (c) => {
    const file = c.req.param('file');
    const id = file.replace(/\.wav$/i, '');
    const entry = mediaCache.get(`audio:${id}`);
    if (!entry) {
      return c.json({ error: 'Audio clip expired or not found' }, 404);
    }

    return new Response(new Uint8Array(entry.buf), {
      status: 200,
      headers: {
        'Content-Type': entry.mime,
        'Content-Length': String(entry.buf.length),
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      },
    });
  });

  // Same-origin CORS-safe high-res image proxy for Remotion Player & WebCodecs MP4 export
  router.get('/image', async (c) => {
    const rawUrl = c.req.query('url');
    if (!rawUrl) return c.json({ error: 'Missing url query parameter' }, 400);

    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return c.json({ error: 'Invalid URL' }, 400);
    }

    if (parsed.protocol !== 'https:' || !isAllowedImageHost(parsed.hostname)) {
      return c.json({ error: 'Disallowed image host' }, 403);
    }

    const cacheKey = `img:${rawUrl}`;
    const cached = mediaCache.get(cacheKey);
    if (cached) {
      return new Response(new Uint8Array(cached.buf), {
        status: 200,
        headers: {
          'Content-Type': cached.mime,
          'Cache-Control': 'public, max-age=86400',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const upstream = await fetch(rawUrl, {
        headers: {
          'User-Agent': 'KineMotionStudio/1.0 (https://kine-studio.onrender.com)',
          Accept: 'image/webp,image/jpeg,image/png,*/*',
        },
        signal: controller.signal,
      });

      if (!upstream.ok) {
        return c.json({ error: `Upstream image HTTP ${upstream.status}` }, 502);
      }

      const contentType = upstream.headers.get('content-type') || 'image/jpeg';
      if (!contentType.startsWith('image/')) {
        return c.json({ error: 'Upstream response is not an image' }, 422);
      }

      const buf = Buffer.from(await upstream.arrayBuffer());
      if (buf.length > 8 * 1024 * 1024) {
        return c.json({ error: 'Image too large' }, 413);
      }

      mediaCache.set(cacheKey, buf, contentType);
      return new Response(new Uint8Array(buf), {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=86400',
          'Access-Control-Allow-Origin': '*',
        },
      });
    } catch {
      return c.json({ error: 'Failed to fetch upstream image' }, 504);
    } finally {
      clearTimeout(timer);
    }
  });

  // On-demand single-scene Neural TTS regeneration from Studio Inspector
  router.post('/tts', async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = TtsBodySchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'Invalid TTS request' }, 400);
    }
    const result = await synthesizeNeuralVoiceover(
      parsed.data.text,
      parsed.data.voiceName,
      config.geminiApiKey
    );
    if (!result) {
      return c.json({ error: 'Neural TTS unavailable right now' }, 503);
    }
    return c.json(result, 200);
  });

  // On-demand scene image search/swap from Studio Inspector
  router.post('/search-image', async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = ImageSearchSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'Invalid image search query' }, 400);
    }
    const hit = await resolveVisualForScene(parsed.data.query, parsed.data.query, new Set());
    if (!hit) {
      return c.json({ error: 'No matching high-resolution visual found' }, 404);
    }
    return c.json(hit, 200);
  });

  return router;
}
