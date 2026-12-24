import type { KineStoryboard, VoiceName, WordTiming } from '@kine/shared';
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

function buildWavHeader(pcmBytes: number, sampleRate: number): Buffer {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBytes, 4);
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
  header.writeUInt32LE(pcmBytes, 40);
  return header;
}

function estimateSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!clean) return 1;
  if (/^\d+$/.test(clean)) return Math.max(1, Math.min(4, clean.length));
  const groups = clean.match(/[aeiouy]+/g);
  const count = groups ? groups.length : 1;
  return Math.max(1, count - (clean.endsWith('e') && count > 1 ? 1 : 0));
}

function computeWordTimings(
  script: string,
  speechStartSec: number,
  speechEndSec: number
): WordTiming[] {
  const words = script.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const activeSpan = Math.max(0.4, speechEndSec - speechStartSec);

  // Weight each word by syllable count + natural punctuation pause weight
  const weights = words.map((w) => {
    const syl = estimateSyllables(w);
    const charBonus = Math.min(2.2, w.length / 5);
    const commaPause = /[,;:]$/.test(w) ? 1.5 : 0;
    const periodPause = /[.!?—–]$/.test(w) ? 2.6 : 0;
    return Math.max(0.9, syl * 1.15 + charBonus * 0.45 + commaPause + periodPause);
  });

  const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;
  let cursor = speechStartSec;

  return words.map((word, idx) => {
    const dur = (weights[idx] / totalWeight) * activeSpan;
    const startSec = Number(cursor.toFixed(3));
    cursor += dur;
    const endSec = Number(Math.min(speechEndSec, cursor).toFixed(3));
    return { word, startSec, endSec };
  });
}

/**
 * Parses PCM samples from Gemini TTS WAV/L16, trims dead leading & trailing silence,
 * computes a 36-bar real RMS loudness envelope, and computes syllable-weighted word timings.
 */
function analyzeAndTrimWav(
  rawBuf: Buffer,
  mimeType: string,
  script: string
): {
  buf: Buffer;
  pcm: Buffer;
  sampleRate: number;
  durationSec: number;
  wordTimings: WordTiming[];
  audioEnvelope: number[];
} {
  let sampleRate = 24000;
  let pcm: Buffer;

  if (rawBuf.length > 44 && rawBuf.subarray(0, 4).toString('ascii') === 'RIFF') {
    sampleRate = rawBuf.readUInt32LE(24) || 24000;
    // Locate exact "data" subchunk dynamically
    let offset = 12;
    let dataStart = 44;
    let dataSize = rawBuf.length - 44;
    while (offset + 8 <= rawBuf.length) {
      const chunkId = rawBuf.subarray(offset, offset + 4).toString('ascii');
      const chunkSize = rawBuf.readUInt32LE(offset + 4);
      if (chunkId === 'data') {
        dataStart = offset + 8;
        dataSize = Math.min(chunkSize, rawBuf.length - dataStart);
        break;
      }
      offset += 8 + chunkSize;
    }
    pcm = rawBuf.subarray(dataStart, dataStart + dataSize);
  } else {
    const rateMatch = mimeType.match(/rate=(\d+)/i);
    sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
    pcm = rawBuf;
  }

  const totalSamples = Math.floor(pcm.length / 2);
  if (totalSamples < 400) {
    const header = buildWavHeader(pcm.length, sampleRate);
    const dur = Math.max(1.5, totalSamples / sampleRate);
    return {
      buf: Buffer.concat([header, pcm]),
      pcm,
      sampleRate,
      durationSec: dur,
      wordTimings: computeWordTimings(script, 0.06, Math.max(0.5, dur - 0.15)),
      audioEnvelope: Array(36).fill(0.4),
    };
  }

  // Scan 10ms RMS energy windows to detect exact speech boundaries
  const winSamples = Math.max(1, Math.floor(sampleRate * 0.01));
  const numWins = Math.floor(totalSamples / winSamples);
  const winRms: number[] = new Array(numWins);
  let maxRms = 0.001;

  for (let w = 0; w < numWins; w++) {
    let sumSq = 0;
    const base = w * winSamples;
    for (let j = 0; j < winSamples; j++) {
      const s = pcm.readInt16LE((base + j) * 2) / 32768;
      sumSq += s * s;
    }
    const rms = Math.sqrt(sumSq / winSamples);
    winRms[w] = rms;
    if (rms > maxRms) maxRms = rms;
  }

  // Gentle silence threshold (0.004) so soft leading consonants ("F", "S", "Th", "H") are NEVER clipped!
  const threshold = Math.min(0.006, Math.max(0.003, maxRms * 0.02));
  let firstSpeechWin = 0;
  let lastSpeechWin = numWins - 1;
  for (let w = 0; w < numWins; w++) {
    if (winRms[w] >= threshold) {
      firstSpeechWin = w;
      break;
    }
  }
  for (let w = numWins - 1; w >= 0; w--) {
    if (winRms[w] >= threshold) {
      lastSpeechWin = w;
      break;
    }
  }

  // Keep generous 140ms lead-in safety pad and 240ms natural tail so zero syllables ever clip
  const trimStartWin = Math.max(0, firstSpeechWin - 14);
  const trimEndWin = Math.min(numWins - 1, lastSpeechWin + 24);
  const trimStartByte = trimStartWin * winSamples * 2;
  const trimEndByte = Math.min(pcm.length, (trimEndWin + 1) * winSamples * 2);
  const trimmedPcm =
    trimEndByte > trimStartByte + 2000 ? pcm.subarray(trimStartByte, trimEndByte) : pcm;

  const trimmedSamples = Math.floor(trimmedPcm.length / 2);
  const trimmedDurationSec = Math.max(1.2, trimmedSamples / sampleRate);

  const speechStartSec = Math.max(0.06, (firstSpeechWin - trimStartWin) * 0.01);
  const speechEndSec = Math.min(
    trimmedDurationSec - 0.08,
    Math.max(speechStartSec + 0.4, (lastSpeechWin - trimStartWin + 1) * 0.01)
  );

  // Compute 36 normalized RMS bars for the live vocal waveform visualizer
  const bucketCount = 36;
  const bucketSamples = Math.max(1, Math.floor(trimmedSamples / bucketCount));
  const audioEnvelope: number[] = [];
  for (let b = 0; b < bucketCount; b++) {
    let sumSq = 0;
    const base = b * bucketSamples;
    const end = Math.min(trimmedSamples, base + bucketSamples);
    for (let j = base; j < end; j++) {
      const s = trimmedPcm.readInt16LE(j * 2) / 32768;
      sumSq += s * s;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, end - base));
    audioEnvelope.push(Number(Math.min(1, rms / Math.max(0.02, maxRms * 0.78)).toFixed(2)));
  }

  const header = buildWavHeader(trimmedPcm.length, sampleRate);
  return {
    buf: Buffer.concat([header, trimmedPcm]),
    pcm: trimmedPcm,
    sampleRate,
    durationSec: trimmedDurationSec,
    wordTimings: computeWordTimings(script, speechStartSec, speechEndSec),
    audioEnvelope,
  };
}

export async function synthesizeNeuralVoiceover(
  text: string,
  voiceName: VoiceName,
  apiKey: string
): Promise<{
  audioUrl: string;
  pcm: Buffer;
  sampleRate: number;
  durationSec: number;
  wordTimings: WordTiming[];
  audioEnvelope: number[];
} | null> {
  const cleaned = text.trim();
  if (!cleaned || !apiKey) return null;

  const ttsModels = [
    'gemini-2.5-flash-preview-tts',
    'gemini-3.8-flash-lite-tts',
    'gemini-3.1-flash-tts-preview',
    'gemini-3.8-flash-tts',
  ];

  for (const model of ttsModels) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 16000);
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
                  text: `Read aloud crisply and naturally like a modern documentary narrator at a steady engaging pace (no intro or extra words): ${cleaned}`,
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
      const analyzed = analyzeAndTrimWav(rawBuf, inline.mimeType || 'audio/wav', cleaned);
      const id = mediaCache.putAudio(analyzed.buf, 'audio/wav');
      return {
        audioUrl: `/api/media/audio/${id}.wav`,
        pcm: analyzed.pcm,
        sampleRate: analyzed.sampleRate,
        durationSec: analyzed.durationSec,
        wordTimings: analyzed.wordTimings,
        audioEnvelope: analyzed.audioEnvelope,
      };
    } catch {
      // Try next TTS model
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

/** 100% Free & Active Pixabay HD Moving Video B-Roll (150k+ free clips, instant key at pixabay.com/api/docs/) */
async function searchPixabayVideo(
  query: string,
  pixabayApiKey: string,
  usedUrls: Set<string>
): Promise<{ videoUrl: string; attribution: string } | null> {
  if (!pixabayApiKey) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);
  try {
    const u = `https://pixabay.com/api/videos/?key=${encodeURIComponent(pixabayApiKey)}&q=${encodeURIComponent(query)}&per_page=5&safesearch=true`;
    const res = await fetch(u, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      hits?: Array<{
        user?: string;
        videos?: {
          medium?: { url?: string };
          large?: { url?: string };
          small?: { url?: string };
        };
      }>;
    };
    for (const hit of data.hits || []) {
      const url = hit.videos?.medium?.url || hit.videos?.large?.url || hit.videos?.small?.url;
      if (url && !usedUrls.has(url)) {
        usedUrls.add(url);
        return {
          videoUrl: `/api/media/video?url=${encodeURIComponent(url)}`,
          attribution: `Pixabay Video · ${hit.user || 'Creator'}`,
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

/** Free Coverr Curated HD Stock Video API (free demo key at coverr.co/developers) */
async function searchCoverrVideo(
  query: string,
  coverrApiKey: string,
  usedUrls: Set<string>
): Promise<{ videoUrl: string; attribution: string } | null> {
  if (!coverrApiKey) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);
  try {
    const u = `https://api.coverr.co/videos?query=${encodeURIComponent(query)}&page_size=4&urls=true`;
    const res = await fetch(u, {
      headers: { Authorization: `Bearer ${coverrApiKey}` },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      hits?: Array<{
        title?: string;
        urls?: { mp4?: string; mp4_preview?: string };
      }>;
    };
    for (const hit of data.hits || []) {
      const url = hit.urls?.mp4 || hit.urls?.mp4_preview;
      if (url && !usedUrls.has(url)) {
        usedUrls.add(url);
        return {
          videoUrl: `/api/media/video?url=${encodeURIComponent(url)}`,
          attribution: `Coverr · ${hit.title || 'HD Clip'}`,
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

/** 100% Free ZERO-KEY NASA HD Video Library (space, Earth, climate, storms, solar, rockets, science) */
const NASA_KEYWORDS = /\b(space|planet|earth|star|galaxy|black hole|rocket|orbit|solar|moon|mars|satellite|climate|atmosphere|hurricane|storm|nasa|astronaut|cosmos|nebula|eclipse)\b/i;

async function searchNasaVideo(
  query: string,
  usedUrls: Set<string>
): Promise<{ videoUrl: string; attribution: string } | null> {
  if (!NASA_KEYWORDS.test(query)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);
  try {
    const u = `https://images-api.nasa.gov/search?q=${encodeURIComponent(query)}&media_type=video&page_size=4`;
    const res = await fetch(u, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      collection?: { items?: Array<{ href?: string; data?: Array<{ title?: string }> }> };
    };
    for (const item of data.collection?.items || []) {
      if (!item.href) continue;
      const assetsRes = await fetch(item.href, { signal: controller.signal });
      if (!assetsRes.ok) continue;
      const assets = (await assetsRes.json()) as string[];
      const mp4 = assets.find((a) => /~medium\.mp4$|~small\.mp4$/i.test(a));
      if (mp4) {
        const httpsUrl = mp4.replace(/^http:\/\//i, 'https://');
        if (!usedUrls.has(httpsUrl)) {
          usedUrls.add(httpsUrl);
          return {
            videoUrl: `/api/media/video?url=${encodeURIComponent(httpsUrl)}`,
            attribution: `NASA Video · ${item.data?.[0]?.title?.slice(0, 28) || 'Archive'}`,
          };
        }
      }
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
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

        // 1. Free Moving HD Video B-Roll: Pixabay -> Coverr -> Pexels -> Zero-Key NASA (space/earth/climate)
        if (sIdx === 0) {
          const vidHit =
            (await searchPixabayVideo(q, config.pixabayApiKey, usedUrls)) ||
            (await searchCoverrVideo(q, config.coverrApiKey, usedUrls)) ||
            (await searchPexelsVideo(q, config.pexelsApiKey, usedUrls)) ||
            (await searchNasaVideo(q, usedUrls));
          if (vidHit) {
            resolvedShots.push({ videoUrl: vidHit.videoUrl, imageFit: 'cover', attribution: vidHit.attribution });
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

  // Step 2: Synthesize crisp silence-trimmed Gemini Neural Voiceover with exact word timings & RMS envelope,
  // AND stitch ALL scenes into ONE SINGLE CONTINUOUS MASTER WAV TRACK (zero scene-boundary buffering/cuts!)
  const fps = storyboard.fps || 60;
  const finalScenes = [...scenesWithImages];
  const scenePcms: Array<{ pcm: Buffer; sampleRate: number } | null> = new Array(finalScenes.length).fill(null);

  const batchSize = 3;
  for (let start = 0; start < finalScenes.length; start += batchSize) {
    const slice = finalScenes.slice(start, start + batchSize);
    const results = await Promise.all(
      slice.map(async (sc) => {
        if (!enableVoice || !sc.voiceoverScript) return { scene: sc, pcmInfo: null };
        const tts = await synthesizeNeuralVoiceover(
          sc.voiceoverScript,
          storyboard.voiceName || 'Kore',
          config.geminiApiKey
        );
        if (!tts) return { scene: sc, pcmInfo: null };
        voiceGenerated = true;

        // Frame-exact duration (exact multiple of 1/60s so getSceneTimings has ZERO cumulative drift!)
        // Speech starts at +0.10s into the scene and ends with 0.35s breath before next cut
        const leadInSec = 0.1;
        const durationInFrames = Math.max(fps * 2, Math.ceil((leadInSec + tts.durationSec + 0.35) * fps));
        const exactDurationSec = Number((durationInFrames / fps).toFixed(4));

        // Shift wordTimings by exact leadInSec so subtitle highlight aligns to exact sample start
        const shiftedTimings = tts.wordTimings.map((wt) => ({
          word: wt.word,
          startSec: Number((wt.startSec + leadInSec).toFixed(3)),
          endSec: Number((wt.endSec + leadInSec).toFixed(3)),
        }));

        return {
          scene: {
            ...sc,
            voiceoverAudioUrl: tts.audioUrl,
            wordTimings: shiftedTimings,
            audioEnvelope: tts.audioEnvelope,
            durationSec: exactDurationSec,
          },
          pcmInfo: { pcm: tts.pcm, sampleRate: tts.sampleRate },
        };
      })
    );
    results.forEach((res, offset) => {
      finalScenes[start + offset] = res.scene;
      scenePcms[start + offset] = res.pcmInfo;
    });
  }

  // Stitch all scene PCM clips into ONE continuous 24kHz mono master WAV track aligned to exact Remotion frames!
  let masterAudioUrl: string | undefined;
  const firstValidPcm = scenePcms.find(Boolean);
  if (firstValidPcm) {
    const sampleRate = firstValidPcm.sampleRate || 24000;
    const leadInSec = 0.1;
    let totalFrames = 0;
    const sceneStartFrames: number[] = [];

    for (const sc of finalScenes) {
      sceneStartFrames.push(totalFrames);
      const frames = Math.max(fps, Math.round(sc.durationSec * fps));
      totalFrames += frames;
    }

    const totalDurationSec = totalFrames / fps;
    const totalSamples = Math.ceil(totalDurationSec * sampleRate);
    const masterPcm = Buffer.alloc(totalSamples * 2); // Zero-filled digital silence

    for (let i = 0; i < finalScenes.length; i++) {
      const pcmInfo = scenePcms[i];
      if (!pcmInfo) continue;
      const startSec = sceneStartFrames[i] / fps + leadInSec;
      const byteOffset = Math.max(0, Math.round(startSec * sampleRate) * 2);
      const copyLen = Math.min(pcmInfo.pcm.length, masterPcm.length - byteOffset);
      if (copyLen > 0) {
        pcmInfo.pcm.copy(masterPcm, byteOffset, 0, copyLen);
      }
    }

    const masterWav = Buffer.concat([buildWavHeader(masterPcm.length, sampleRate), masterPcm]);
    const masterId = mediaCache.putAudio(masterWav, 'audio/wav');
    masterAudioUrl = `/api/media/audio/${masterId}.wav`;
  }

  return {
    storyboard: { ...storyboard, masterAudioUrl, scenes: finalScenes },
    voiceGenerated,
    imagesResolved,
  };
}
