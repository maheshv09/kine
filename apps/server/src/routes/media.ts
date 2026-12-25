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

const ALLOWED_VIDEO_HOSTS = new Set([
  'cdn.pixabay.com',
  'player.vimeo.com',
  'cdn.coverr.co',
  'images-assets.nasa.gov',
  'videos.pexels.com',
]);

function isAllowedVideoHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (ALLOWED_VIDEO_HOSTS.has(lower)) return true;
  if (lower.endsWith('.pixabay.com') || lower.endsWith('.coverr.co') || lower.endsWith('.pexels.com')) {
    return true;
  }
  return false;
}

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

  // Stream cached Neural TTS WAV audio with full HTTP 206 Byte-Range support (zero Chrome seek glitches!)
  router.get('/audio/:file', (c) => {
    const file = c.req.param('file');
    const id = file.replace(/\.(wav|mp3)$/i, '');
    const entry = mediaCache.get(`audio:${id}`);
    if (!entry) {
      return c.json({ error: 'Audio clip expired or not found' }, 404);
    }

    const total = entry.buf.length;
    const rangeHeader = c.req.header('range');

    if (rangeHeader) {
      const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
      if (match) {
        const start = match[1] ? parseInt(match[1], 10) : 0;
        const end = match[2] ? Math.min(total - 1, parseInt(match[2], 10)) : total - 1;
        if (start >= 0 && start <= end && start < total) {
          const slice = entry.buf.subarray(start, end + 1);
          return new Response(new Uint8Array(slice), {
            status: 206,
            headers: {
              'Content-Type': entry.mime,
              'Content-Range': `bytes ${start}-${end}/${total}`,
              'Content-Length': String(slice.length),
              'Accept-Ranges': 'bytes',
              'Cache-Control': 'public, max-age=3600',
              'Access-Control-Allow-Origin': '*',
            },
          });
        }
      }
    }

    return new Response(new Uint8Array(entry.buf), {
      status: 200,
      headers: {
        'Content-Type': entry.mime,
        'Content-Length': String(total),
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

  // Same-origin CORS-safe HD video B-roll proxy (Pixabay / Coverr / NASA / Pexels)
  router.get('/video', async (c) => {
    const rawUrl = c.req.query('url');
    if (!rawUrl) return c.json({ error: 'Missing url parameter' }, 400);

    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return c.json({ error: 'Invalid URL' }, 400);
    }

    if (parsed.protocol !== 'https:' || !isAllowedVideoHost(parsed.hostname)) {
      return c.json({ error: 'Disallowed video host' }, 403);
    }

    const range = c.req.header('range');
    const headers: Record<string, string> = {
      'User-Agent': 'KineMotionStudio/1.0',
    };
    if (range) headers.Range = range;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);
    try {
      const upstream = await fetch(rawUrl, { headers, signal: controller.signal });
      if (!upstream.ok && upstream.status !== 206) {
        return c.json({ error: `Upstream video HTTP ${upstream.status}` }, 502);
      }

      const respHeaders = new Headers();
      respHeaders.set('Content-Type', upstream.headers.get('content-type') || 'video/mp4');
      respHeaders.set('Accept-Ranges', 'bytes');
      respHeaders.set('Cache-Control', 'public, max-age=86400');
      respHeaders.set('Access-Control-Allow-Origin', '*');
      const contentLen = upstream.headers.get('content-length');
      const contentRange = upstream.headers.get('content-range');
      if (contentLen) respHeaders.set('Content-Length', contentLen);
      if (contentRange) respHeaders.set('Content-Range', contentRange);

      return new Response(upstream.body, {
        status: upstream.status,
        headers: respHeaders,
      });
    } catch {
      return c.json({ error: 'Failed to stream upstream video' }, 504);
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
      config.geminiApiKey,
      config.groqApiKey
    );
    if (!result) {
      return c.json({ error: 'Neural TTS unavailable right now' }, 503);
    }
    return c.json(
      {
        audioUrl: result.audioUrl,
        durationSec: result.durationSec,
        wordTimings: result.wordTimings,
        audioEnvelope: result.audioEnvelope,
      },
      200
    );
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
