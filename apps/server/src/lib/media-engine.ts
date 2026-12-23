import type { KineStoryboard, VoiceName } from '@kine/shared';
import type { ServerConfig } from '../config.js';
import { mediaCache } from './media-cache.js';

export interface ResolvedImage {
  rawUrl: string;
  proxiedUrl: string;
  width: number;
  height: number;
  imageFit: 'cover' | 'portrait-card';
  attribution: string;
}

const USER_AGENT = 'KineMotionStudio/1.0 (https://kine-studio.onrender.com)';

function isGoodImageUrl(url: string, title = ''): boolean {
  const lower = url.toLowerCase();
  const titleLower = title.toLowerCase();
  if (lower.includes('.svg') || lower.includes('.gif') || lower.includes('.tif') || lower.includes('.pdf')) {
    return false;
  }
  if (
    lower.includes('flag_of_') ||
    lower.includes('coat_of_arms') ||
    lower.includes('icon') ||
    lower.includes('logo') ||
    lower.includes('collage') ||
    titleLower.includes('collage') ||
    titleLower.includes('grid') ||
    titleLower.includes('poster')
  ) {
    return false;
  }
  return lower.startsWith('https://');
}

function wrapProxyUrl(rawUrl: string): string {
  return `/api/media/image?url=${encodeURIComponent(rawUrl)}`;
}

/** Exact Wikipedia subject lookup via opensearch + REST summary — nails iconic people, landmarks & places */
async function searchExactWikipediaSubject(
  query: string,
  usedUrls: Set<string>
): Promise<ResolvedImage | null> {
  const words = query.trim().split(/\s+/).filter(Boolean);
  const candidates = Array.from(
    new Set([
      query.trim(),
      words.length >= 2 ? words.slice(0, 2).join(' ') : '',
      words.length >= 3 ? words.slice(0, 3).join(' ') : '',
    ].filter(Boolean))
  );

  for (const term of candidates) {
    try {
      const searchUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(term)}&limit=3&format=json`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      try {
        const sr = await fetch(searchUrl, {
          headers: { 'User-Agent': USER_AGENT },
          signal: controller.signal,
        });
        if (!sr.ok) continue;
        const sd = (await sr.json()) as [string, string[]];
        const titles = sd[1] || [];
        const termTokens = term
          .toLowerCase()
          .split(/\s+/)
          .filter((w) => w.length > 1);

        for (const title of titles) {
          const titleLower = title.toLowerCase();
          // Ensure the Wikipedia article title genuinely matches our target subject
          const matchCount = termTokens.filter((tok) => titleLower.includes(tok)).length;
          if (matchCount === 0) continue;
          if (termTokens.length >= 2 && matchCount < 2 && !titleLower.startsWith(termTokens[0])) {
            continue;
          }

          const sumUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`;
          const sumRes = await fetch(sumUrl, {
            headers: { 'User-Agent': USER_AGENT },
            signal: controller.signal,
          });
          if (!sumRes.ok) continue;
          const sum = (await sumRes.json()) as {
            title?: string;
            thumbnail?: { source: string; width: number; height: number };
            originalimage?: { source: string; width: number; height: number };
          };

          // Prefer crisp ~1280px thumbnail (fast) or original if modest size
          const img =
            sum.originalimage && sum.originalimage.width <= 1800 && sum.originalimage.width >= 480
              ? sum.originalimage
              : sum.thumbnail;
          if (!img?.source || !isGoodImageUrl(img.source, sum.title || '')) continue;
          if (usedUrls.has(img.source)) continue;
          if (img.width < 320 && img.height < 320) continue;

          // Request high-res 1280px thumb when coming from Wikimedia thumb URL
          const upgradedUrl = img.source.replace(/\/\d+px-/, '/1280px-');
          const isPortrait = img.height > img.width * 1.04;
          return {
            rawUrl: upgradedUrl,
            proxiedUrl: wrapProxyUrl(upgradedUrl),
            width: img.width,
            height: img.height,
            imageFit: isPortrait ? 'portrait-card' : 'cover',
            attribution: `Wikipedia · ${sum.title || title}`,
          };
        }
      } finally {
        clearTimeout(timer);
      }
    } catch {
      // Try next candidate
    }
  }
  return null;
}

async function searchWikipediaImage(query: string, usedUrls: Set<string>): Promise<ResolvedImage | null> {
  try {
    const u = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrnamespace=0&gsrsearch=${encodeURIComponent(query)}&gsrlimit=6&prop=pageimages&pithumbsize=1280&pilicense=any&format=json`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    try {
      const res = await fetch(u, { headers: { 'User-Agent': USER_AGENT }, signal: controller.signal });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        query?: {
          pages?: Record<
            string,
            { index?: number; title?: string; thumbnail?: { source: string; width: number; height: number } }
          >;
        };
      };
      const queryTokens = query
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 2);
      const pages = Object.values(data.query?.pages || []).sort(
        (a, b) => (a.index ?? 99) - (b.index ?? 99)
      );
      for (const p of pages) {
        const thumb = p.thumbnail;
        if (!thumb?.source || !isGoodImageUrl(thumb.source, p.title || '')) continue;
        if (usedUrls.has(thumb.source)) continue;
        if (thumb.width < 420 && thumb.height < 420) continue;
        // Require title relevance so unrelated mentions don't sneak through
        const titleLower = (p.title || '').toLowerCase();
        if (queryTokens.length > 0 && !queryTokens.some((tok) => titleLower.includes(tok))) {
          continue;
        }

        const isPortrait = thumb.height > thumb.width * 1.04;
        return {
          rawUrl: thumb.source,
          proxiedUrl: wrapProxyUrl(thumb.source),
          width: thumb.width,
          height: thumb.height,
          imageFit: isPortrait ? 'portrait-card' : 'cover',
          attribution: p.title ? `Wikimedia · ${p.title}` : 'Wikimedia Commons',
        };
      }
      return null;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

async function searchOpenverseImage(query: string, usedUrls: Set<string>): Promise<ResolvedImage | null> {
  try {
    const u = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=8&aspect_ratio=wide`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    try {
      const res = await fetch(u, { headers: { 'User-Agent': USER_AGENT }, signal: controller.signal });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        results?: Array<{
          url?: string;
          width?: number;
          height?: number;
          creator?: string;
          source?: string;
          title?: string;
        }>;
      };
      for (const item of data.results || []) {
        if (!item.url || !isGoodImageUrl(item.url, item.title || '')) continue;
        if (usedUrls.has(item.url)) continue;
        const w = item.width || 1024;
        const h = item.height || 680;
        if (w < 640) continue;

        return {
          rawUrl: item.url,
          proxiedUrl: wrapProxyUrl(item.url),
          width: w,
          height: h,
          imageFit: h > w * 1.05 ? 'portrait-card' : 'cover',
          attribution: item.creator ? `CC · ${item.creator}` : `Openverse · ${item.source || 'CC'}`,
        };
      }
      return null;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

async function searchWikimediaCommonsImage(query: string, usedUrls: Set<string>): Promise<ResolvedImage | null> {
  try {
    const u = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(query)}&gsrlimit=6&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1280&format=json`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    try {
      const res = await fetch(u, { headers: { 'User-Agent': USER_AGENT }, signal: controller.signal });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        query?: {
          pages?: Record<
            string,
            { imageinfo?: Array<{ thumburl?: string; url?: string; width?: number; height?: number; mime?: string }> }
          >;
        };
      };
      for (const p of Object.values(data.query?.pages || [])) {
        const info = p.imageinfo?.[0];
        const url = info?.thumburl || info?.url;
        if (!url || !isGoodImageUrl(url)) continue;
        if (!info?.mime || !/^image\/(jpeg|png|webp)/.test(info.mime)) continue;
        if (usedUrls.has(url)) continue;
        const w = info.width || 1280;
        const h = info.height || 720;
        if (w < 640) continue;

        return {
          rawUrl: url,
          proxiedUrl: wrapProxyUrl(url),
          width: w,
          height: h,
          imageFit: h > w * 1.05 ? 'portrait-card' : 'cover',
          attribution: 'Wikimedia Commons',
        };
      }
      return null;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

export async function resolveVisualForScene(
  visualQuery: string,
  fallbackKeywords: string,
  usedUrls: Set<string>
): Promise<ResolvedImage | null> {
  const cleanQuery = visualQuery.trim() || fallbackKeywords.trim();
  if (!cleanQuery) return null;

  // Run exact Wikipedia subject lookup + title-filtered Wiki search + Openverse in parallel!
  const [exactWiki, wikiHit, openverseHit] = await Promise.all([
    searchExactWikipediaSubject(cleanQuery, usedUrls),
    searchWikipediaImage(cleanQuery, usedUrls),
    searchOpenverseImage(cleanQuery, usedUrls),
  ]);

  // 1. Exact Wikipedia article match wins first (guarantees real portraits of Virat Kohli, Sachin, MS Dhoni, exact landmarks!)
  if (exactWiki) {
    usedUrls.add(exactWiki.rawUrl);
    return exactWiki;
  }
  // 2. Landscape title-matched Wikipedia photo or wide Openverse scenic photo
  if (wikiHit && wikiHit.imageFit === 'cover' && wikiHit.width >= 800) {
    usedUrls.add(wikiHit.rawUrl);
    return wikiHit;
  }
  if (openverseHit && openverseHit.imageFit === 'cover') {
    usedUrls.add(openverseHit.rawUrl);
    return openverseHit;
  }
  if (wikiHit) {
    usedUrls.add(wikiHit.rawUrl);
    return wikiHit;
  }

  // Fallback: shorter 2-word query against Wikimedia Commons + Openverse
  const shortQuery = cleanQuery.split(/\s+/).slice(0, 2).join(' ');
  const [commonsHit, openverseShort] = await Promise.all([
    searchWikimediaCommonsImage(shortQuery, usedUrls),
    shortQuery !== cleanQuery ? searchOpenverseImage(shortQuery, usedUrls) : Promise.resolve(null),
  ]);

  const pick = commonsHit || openverseShort;
  if (pick) {
    usedUrls.add(pick.rawUrl);
    return pick;
  }

  return null;
}

function ensureWavBuffer(rawBuf: Buffer, mimeType: string): { buf: Buffer; durationSec: number } {
  // Check if buffer already begins with "RIFF" WAV header
  if (rawBuf.length > 44 && rawBuf.subarray(0, 4).toString('ascii') === 'RIFF') {
    const byteRate = rawBuf.readUInt32LE(28) || 48000;
    const durationSec = Math.max(1.5, (rawBuf.length - 44) / byteRate);
    return { buf: rawBuf, durationSec };
  }

  // Otherwise wrap raw 24kHz 16-bit mono PCM (audio/L16) in a standard RIFF WAV header
  const rateMatch = mimeType.match(/rate=(\d+)/i);
  const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + rawBuf.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(numChannels * (bitsPerSample / 8), 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(rawBuf.length, 40);

  const fullWav = Buffer.concat([header, rawBuf]);
  const durationSec = Math.max(1.5, rawBuf.length / byteRate);
  return { buf: fullWav, durationSec };
}

export async function synthesizeNeuralVoiceover(
  text: string,
  voiceName: VoiceName,
  apiKey: string
): Promise<{ audioUrl: string; durationSec: number } | null> {
  const cleaned = text.trim();
  if (!cleaned || !apiKey) return null;

  const ttsModels = ['gemini-3.8-flash-lite-tts', 'gemini-2.5-flash-preview-tts'];

  for (const model of ttsModels) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Read aloud warmly and smoothly like a broadcast documentary narrator (clear pacing, natural emphasis, no extra commentary): ${cleaned}`,
                },
              ],
            },
          ],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: voiceName || 'Kore',
                },
              },
            },
          },
        }),
      });

      if (!res.ok) continue;
      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ inlineData?: { mimeType?: string; data?: string } }> };
        }>;
      };
      const inline = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
      if (!inline?.data) continue;

      const rawBuf = Buffer.from(inline.data, 'base64');
      const { buf, durationSec } = ensureWavBuffer(rawBuf, inline.mimeType || 'audio/wav');
      const id = mediaCache.putAudio(buf, 'audio/wav');
      return {
        audioUrl: `/api/media/audio/${id}.wav`,
        durationSec,
      };
    } catch {
      // Try next TTS model
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

/** Optional ₹0 Free Pexels HD Moving Video B-Roll (activates automatically when PEXELS_API_KEY is set) */
async function searchPexelsVideo(
  query: string,
  pexelsApiKey: string,
  usedUrls: Set<string>
): Promise<{ videoUrl: string; attribution: string } | null> {
  if (!pexelsApiKey) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const u = `https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&per_page=4&orientation=landscape`;
    const res = await fetch(u, {
      headers: { Authorization: pexelsApiKey },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      videos?: Array<{
        user?: { name?: string };
        video_files?: Array<{ link?: string; width?: number; file_type?: string }>;
      }>;
    };
    for (const vid of data.videos || []) {
      const mp4 = (vid.video_files || [])
        .filter((f) => f.file_type === 'video/mp4' && f.link && (f.width ?? 0) >= 720 && (f.width ?? 0) <= 1920)
        .sort((a, b) => (b.width ?? 0) - (a.width ?? 0))[0];
      if (mp4?.link && !usedUrls.has(mp4.link)) {
        usedUrls.add(mp4.link);
        return {
          videoUrl: mp4.link,
          attribution: `Pexels Video · ${vid.user?.name || 'Creator'}`,
        };
      }
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Optional ~₹0.25/image Flux Schnell AI Art via fal.ai (activates automatically when FAL_KEY is set) */
async function generateFalFluxImage(
  prompt: string,
  falApiKey: string
): Promise<ResolvedImage | null> {
  if (!falApiKey) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);
  try {
    const res = await fetch('https://fal.run/fal-ai/flux/schnell', {
      method: 'POST',
      headers: {
        Authorization: `Key ${falApiKey}`,
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        prompt: `${prompt}, cinematic editorial Kurzgesagt and Studio Ghibli digital art illustration, dramatic lighting, ultra sharp, no text, no watermark`,
        image_size: 'landscape_16_9',
        num_inference_steps: 4,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { images?: Array<{ url?: string; width?: number; height?: number }> };
    const img = data.images?.[0];
    if (!img?.url) return null;
    return {
      rawUrl: img.url,
      proxiedUrl: wrapProxyUrl(img.url),
      width: img.width || 1280,
      height: img.height || 720,
      imageFit: 'cover',
      attribution: 'Flux Schnell GenAI',
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Enriches a storyboard with multi-shot B-roll visuals (optional Pexels MP4 / Flux Schnell AI art / HD photo multi-cuts) + neural voiceover audio */
export async function enrichStoryboardMedia(
  storyboard: KineStoryboard,
  config: ServerConfig,
  options?: { enableAiVoice?: boolean }
): Promise<{ storyboard: KineStoryboard; voiceGenerated: boolean; imagesResolved: number }> {
  const enableVoice = options?.enableAiVoice !== false && Boolean(config.geminiApiKey);
  const needsImages = storyboard.templateId === 'cinematic-explainer';
  const usedUrls = new Set<string>();
  let imagesResolved = 0;
  let voiceGenerated = false;

  // Step 1: Resolve 2 distinct visual shots per scene so the video cuts dynamically every ~3-4s!
  const scenesWithImages = [...storyboard.scenes];
  if (needsImages) {
    for (let i = 0; i < scenesWithImages.length; i++) {
      const sc = scenesWithImages[i];
      if (sc.bRollShots && sc.bRollShots.length > 0) {
        imagesResolved += sc.bRollShots.length;
        continue;
      }

      const shotQueries = Array.from(
        new Set(
          [
            sc.visualQuery || sc.headline,
            ...(sc.bRollQueries || []),
          ]
            .map((q) => q.trim())
            .filter(Boolean)
        )
      ).slice(0, 2);

      // Ensure at least 2 distinct queries when no procedural cutaway module is active
      if (shotQueries.length < 2 && (!sc.visualModule || sc.visualModule === 'none')) {
        shotQueries.push(`${sc.headline.split(/\s+/).slice(0, 3).join(' ')} ${storyboard.title.split(/\s+/).slice(0, 2).join(' ')}`);
      }

      const resolvedShots: NonNullable<typeof sc.bRollShots> = [];

      for (let sIdx = 0; sIdx < shotQueries.length; sIdx++) {
        const q = shotQueries[sIdx];

        // 1. Optional ₹0 Free Pexels moving MP4 video B-roll (when PEXELS_API_KEY is configured)
        if (config.pexelsApiKey && sIdx === 0) {
          const pex = await searchPexelsVideo(q, config.pexelsApiKey, usedUrls);
          if (pex) {
            resolvedShots.push({ videoUrl: pex.videoUrl, imageFit: 'cover', attribution: pex.attribution });
            imagesResolved++;
            continue;
          }
        }

        // 2. Optional ~₹0.25/image Flux Schnell GenAI illustration (when FAL_KEY is configured)
        if (config.falApiKey && sc.visualPrompt && sIdx === 0) {
          const flux = await generateFalFluxImage(sc.visualPrompt, config.falApiKey);
          if (flux) {
            resolvedShots.push({
              imageUrl: flux.proxiedUrl,
              imageFit: flux.imageFit,
              attribution: flux.attribution,
            });
            imagesResolved++;
            continue;
          }
        }

        // 3. ₹0 Default: Exact Wikipedia Subject + Openverse HD Multi-Shot Photography
        const hit = await resolveVisualForScene(q, storyboard.title, usedUrls);
        if (hit) {
          resolvedShots.push({
            imageUrl: hit.proxiedUrl,
            imageFit: hit.imageFit,
            attribution: hit.attribution,
          });
          imagesResolved++;
        }
      }

      if (resolvedShots.length > 0) {
        scenesWithImages[i] = {
          ...sc,
          imageUrl: resolvedShots[0].imageUrl || sc.imageUrl,
          videoUrl: resolvedShots[0].videoUrl || sc.videoUrl,
          imageFit: resolvedShots[0].imageFit || sc.imageFit,
          imageAttribution: resolvedShots[0].attribution || sc.imageAttribution,
          bRollShots: resolvedShots,
        };
      }
    }
  }

  // Step 2: Synthesize crisp Gemini Neural Voiceover for all scenes in parallel!
  const finalScenes = await Promise.all(
    scenesWithImages.map(async (sc) => {
      if (!enableVoice || !sc.voiceoverScript) return sc;
      const tts = await synthesizeNeuralVoiceover(
        sc.voiceoverScript,
        storyboard.voiceName || 'Kore',
        config.geminiApiKey
      );
      if (!tts) return sc;
      voiceGenerated = true;
      const syncedDuration = Math.max(4.0, Math.min(14.5, Number((tts.durationSec + 0.65).toFixed(1))));
      return {
        ...sc,
        voiceoverAudioUrl: tts.audioUrl,
        durationSec: syncedDuration,
      };
    })
  );

  return {
    storyboard: { ...storyboard, scenes: finalScenes },
    voiceGenerated,
    imagesResolved,
  };
}
