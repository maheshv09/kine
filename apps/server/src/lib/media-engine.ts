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

const PLACE_OR_LANDMARK_QUERY_RE =
  /\b(tourist|places?|palace|fort|fortress|castle|temple|mandir|mosque|masjid|church|cathedral|caves?|park|gardens?|lake|dam|hills?|mountains?|peaks?|valley|beach|island|city|town|monument|heritage|architecture|museum|bridge|tower|waterfalls?|falls|river|forest|sanctuary|ghats?|wada|mahal|memorial|tomb|stupa|ruins|market|street|plaza|square|stadium|arena|ground|venue|oval)\b/i;

const HUMAN_BIO_DESCRIPTION_RE =
  /\b(born \d{4}|politician|actor|actress|singer|musician|imam|prince|princess|spiritual leader|businessman|entrepreneur|cricketer|footballer|athlete|player|writer|author|poet|philosopher|monarch|emperor|king of|queen of|president of|prime minister|director|comedian|youtuber|model|journalist|scientist|general|soldier)\b/i;

const LANDMARK_TITLE_WORD_RE =
  /\b(palace|fort|fortress|castle|temple|mandir|mosque|church|cathedral|cave|caves|park|garden|gardens|lake|dam|hill|hills|mountain|peak|valley|beach|island|monument|museum|bridge|tower|waterfall|falls|river|forest|sanctuary|ghat|wada|mahal|memorial|tomb|stupa|stadium|airport|station|university|college)\b/i;

function isUnwantedHumanBioForPlaceQuery(
  query: string,
  contextHint: string,
  articleTitle: string,
  description = '',
  extract = ''
): boolean {
  const isPlaceQuery =
    PLACE_OR_LANDMARK_QUERY_RE.test(query) || PLACE_OR_LANDMARK_QUERY_RE.test(contextHint);
  if (!isPlaceQuery) return false;
  // If the Wikipedia article title itself is a monument/building/place (e.g. "Aga Khan Palace"), allow it!
  if (LANDMARK_TITLE_WORD_RE.test(articleTitle)) return false;
  const bioSignal = `${description} ${extract.slice(0, 200)}`;
  return HUMAN_BIO_DESCRIPTION_RE.test(bioSignal);
}

/** Rejects archival photos from a different tournament/event year (e.g. 2011 WC or 2019 WC when topic is 2026!) */
function hasConflictingEventYear(
  targetContext: string,
  url: string,
  title = ''
): boolean {
  const targetYears = Array.from(targetContext.matchAll(/\b(19\d{2}|20\d{2})\b/g)).map((m) =>
    Number(m[1])
  );
  if (targetYears.length === 0) return false;
  const maxTargetYear = Math.max(...targetYears);
  // Only enforce strict anti-old-year filtering for modern/recent topics (2022+)
  if (maxTargetYear < 2022) return false;

  const candidateText = `${decodeURIComponent(url)} ${title}`;
  const candidateYears = Array.from(candidateText.matchAll(/\b(19\d{2}|20\d{2})\b/g)).map((m) =>
    Number(m[1])
  );
  // If the candidate image explicitly tags an older year (more than 2 years before targetYear, e.g. 2011 vs 2026), reject it!
  return candidateYears.some((y) => y < maxTargetYear - 2 && !targetYears.includes(y));
}

function isGoodImageUrl(url: string, title = '', targetContext = ''): boolean {
  const lower = url.toLowerCase();
  const titleLower = title.toLowerCase();
  if (lower.includes('.svg') || lower.includes('.gif') || lower.includes('.tif') || lower.includes('.pdf')) {
    return false;
  }
  if (targetContext && hasConflictingEventYear(targetContext, url, title)) {
    return false;
  }
  if (
    lower.includes('flag_of_') ||
    lower.includes('coat_of_arms') ||
    lower.includes('locator_map') ||
    lower.includes('location_map') ||
    /(?:^|[_\-\s/])(map|maps|district|districts|taluk|census|soil|soils|topographic|administrative|political|relief|atlas|diagram|chart|graph|infographic|schematic|blueprint|timeline|manuscript|birch|parchment|folio|inscription|codex|scroll|papyrus|page_of|book_page|flowchart|framework|figure|fig|slide|screenshot|inspiron|residential|suburban|garage)(?:[_\-\s.]|$)/i.test(
      lower
    ) ||
    lower.includes('icon') ||
    lower.includes('logo') ||
    lower.includes('plaque') ||
    lower.includes('stamp') ||
    lower.includes('signature') ||
    lower.includes('collage') ||
    lower.includes('manga') ||
    lower.includes('anime') ||
    lower.includes('jojo') ||
    lower.includes('comic') ||
    lower.includes('book_cover') ||
    lower.includes('album_cover') ||
    titleLower.includes('manga') ||
    titleLower.includes('anime') ||
    titleLower.includes('stone ocean') ||
    titleLower.includes('backyard cricket') ||
    titleLower.includes('village cricket') ||
    titleLower.includes('collage') ||
    titleLower.includes('map of') ||
    titleLower.includes('district') ||
    titleLower.includes('diagram') ||
    titleLower.includes('manuscript') ||
    titleLower.includes('birch bark') ||
    titleLower.includes('parchment') ||
    titleLower.includes('chart') ||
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

/**
 * Exact Wikipedia subject lookup via full-text search + REST summary with place-vs-person disambiguation.
 * Never truncates "Aga Khan Palace" -> "Aga Khan" (person) when looking up a landmark/place!
 */
async function searchExactWikipediaSubject(
  query: string,
  contextHint: string,
  usedUrls: Set<string>
): Promise<ResolvedImage | null> {
  const cleaned = query.trim();
  if (!cleaned) return null;
  const words = cleaned.split(/\s+/).filter(Boolean);
  const hasPlaceWord = PLACE_OR_LANDMARK_QUERY_RE.test(cleaned);

  // Order candidates from most specific (full query, 4 words, 3 words) to broader.
  // CRITICAL: Never slice a 3+ word place/landmark query ("Aga Khan Palace") down to 2 words ("Aga Khan")!
  const rawCandidates = [
    cleaned,
    words.length >= 4 ? words.slice(0, 4).join(' ') : '',
    words.length >= 3 ? words.slice(0, 3).join(' ') : '',
    !hasPlaceWord && words.length >= 2 ? words.slice(0, 2).join(' ') : '',
  ].filter(Boolean);
  const candidates = Array.from(new Set(rawCandidates));

  for (const term of candidates) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      // Use full-text Wikipedia search (srsearch) instead of strict prefix-only opensearch
      // so "Aga Khan Palace Pune" immediately finds "Aga Khan Palace"!
      const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(term)}&srlimit=4&format=json`;
      const sr = await fetch(searchUrl, {
        headers: { 'User-Agent': USER_AGENT },
        signal: controller.signal,
      });
      if (!sr.ok) continue;
      const sd = (await sr.json()) as {
        query?: { search?: Array<{ title?: string; snippet?: string }> };
      };
      const hits = sd.query?.search || [];
      const termTokens = term
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 2);

      for (const hit of hits) {
        const title = hit.title || '';
        if (!title) continue;
        const titleLower = title.toLowerCase();
        const matchCount = termTokens.filter((tok) => titleLower.includes(tok)).length;
        if (matchCount === 0) continue;
        // If searching a landmark like "Aga Khan Palace", require the landmark noun or >=2 matching tokens
        if (hasPlaceWord && termTokens.length >= 2 && matchCount < 2) {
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
          description?: string;
          extract?: string;
          thumbnail?: { source: string; width: number; height: number };
          originalimage?: { source: string; width: number; height: number };
        };

        if (
          isUnwantedHumanBioForPlaceQuery(
            cleaned,
            contextHint,
            sum.title || title,
            sum.description || '',
            sum.extract || ''
          )
        ) {
          continue;
        }

        const img =
          sum.originalimage && sum.originalimage.width <= 2400 && sum.originalimage.width >= 760
            ? sum.originalimage
            : sum.thumbnail;
        if (!img?.source || !isGoodImageUrl(img.source, sum.title || '', `${cleaned} ${contextHint}`)) {
          continue;
        }
        const upgradedUrl = img.source.replace(/\/\d+px-/, '/1600px-');
        if (usedUrls.has(img.source) || usedUrls.has(upgradedUrl)) continue;
        // Enforce crisp HD resolution so 9:16 vertical crop never stretches a blurry low-res thumbnail
        if (img.width < 680 && img.height < 680) continue;

        const isPortrait = img.height > img.width * 1.08;
        return {
          rawUrl: upgradedUrl,
          proxiedUrl: wrapProxyUrl(upgradedUrl),
          width: img.width,
          height: img.height,
          imageFit: isPortrait ? 'portrait-card' : 'cover',
          attribution: `Wikipedia · ${sum.title || title}`,
        };
      }
    } catch {
      // Try next candidate
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

async function searchWikipediaImage(
  query: string,
  contextHint: string,
  usedUrls: Set<string>
): Promise<ResolvedImage | null> {
  try {
    const u = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrnamespace=0&gsrsearch=${encodeURIComponent(query)}&gsrlimit=6&prop=pageimages&pithumbsize=1600&pilicense=any&format=json`;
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
        if (!thumb?.source || !isGoodImageUrl(thumb.source, p.title || '', `${query} ${contextHint}`)) {
          continue;
        }
        if (usedUrls.has(thumb.source)) continue;
        if (thumb.width < 720 && thumb.height < 720) continue;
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

async function searchWikimediaCommonsImage(
  query: string,
  contextHint: string,
  usedUrls: Set<string>
): Promise<ResolvedImage | null> {
  try {
    const u = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(query)}&gsrlimit=8&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1600&format=json`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    try {
      const res = await fetch(u, { headers: { 'User-Agent': USER_AGENT }, signal: controller.signal });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        query?: {
          pages?: Record<
            string,
            {
              title?: string;
              imageinfo?: Array<{ thumburl?: string; url?: string; width?: number; height?: number; mime?: string }>;
            }
          >;
        };
      };
      for (const p of Object.values(data.query?.pages || [])) {
        const info = p.imageinfo?.[0];
        const url = info?.thumburl || info?.url;
        if (!url || !isGoodImageUrl(url, p.title || '', `${query} ${contextHint}`)) continue;
        if (!info?.mime || !/^image\/(jpeg|webp)/.test(info.mime)) continue;
        if (usedUrls.has(url)) continue;
        const w = info.width || 1280;
        const h = info.height || 720;
        if (w < 820) continue;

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
  const isPlaceQuery =
    PLACE_OR_LANDMARK_QUERY_RE.test(cleanQuery) || PLACE_OR_LANDMARK_QUERY_RE.test(fallbackKeywords);

  // STRICT VERIFIED SOURCES ONLY (Wikipedia + Wikimedia Commons — Openverse removed to prevent anime/poster mismatches!)
  const [exactWiki, commonsExact, wikiHit] = await Promise.all([
    searchExactWikipediaSubject(cleanQuery, fallbackKeywords, usedUrls),
    searchWikimediaCommonsImage(cleanQuery, fallbackKeywords, usedUrls),
    searchWikipediaImage(cleanQuery, fallbackKeywords, usedUrls),
  ]);

  if (exactWiki && (!isPlaceQuery || exactWiki.imageFit === 'cover')) {
    usedUrls.add(exactWiki.rawUrl);
    return exactWiki;
  }
  if (commonsExact && commonsExact.imageFit === 'cover' && commonsExact.width >= 800) {
    usedUrls.add(commonsExact.rawUrl);
    return commonsExact;
  }
  if (exactWiki) {
    usedUrls.add(exactWiki.rawUrl);
    return exactWiki;
  }
  if (wikiHit && wikiHit.imageFit === 'cover' && wikiHit.width >= 800) {
    usedUrls.add(wikiHit.rawUrl);
    return wikiHit;
  }
  if (commonsExact) {
    usedUrls.add(commonsExact.rawUrl);
    return commonsExact;
  }
  if (wikiHit) {
    usedUrls.add(wikiHit.rawUrl);
    return wikiHit;
  }

  const sliceCount = isPlaceQuery ? 3 : 2;
  const shortQuery = cleanQuery.split(/\s+/).slice(0, sliceCount).join(' ');
  if (shortQuery && shortQuery !== cleanQuery) {
    const commonsHit = await searchWikimediaCommonsImage(shortQuery, fallbackKeywords, usedUrls);
    if (commonsHit) {
      usedUrls.add(commonsHit.rawUrl);
      return commonsHit;
    }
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

/**
 * Strips any accidental LLM prompt/stage-direction prefixes so Gemini Neural TTS speaks ONLY the exact story script!
 */
export function sanitizeSpokenScript(raw: string): string {
  return raw
    .replace(/^read aloud[^:]*:\s*/i, '')
    .replace(/^(narrator|voiceover|vo|speaker|host|script)\s*:\s*/i, '')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^)]*(pause|music|sfx|tone|voice|beat)[^)]*\)/gi, ' ')
    .replace(/[*_#`~]+/g, '')
    .replace(/^["'“”]+|["'“”]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Estimates duration in seconds of an MP3 buffer from MPEG frame headers or bitrate fallback */
function estimateMp3DurationSec(buf: Buffer, script: string): number {
  let offset = 0;
  // Skip ID3v2 header if present
  if (buf.length > 10 && buf.subarray(0, 3).toString('ascii') === 'ID3') {
    const tagSize =
      ((buf[6] & 0x7f) << 21) |
      ((buf[7] & 0x7f) << 14) |
      ((buf[8] & 0x7f) << 7) |
      (buf[9] & 0x7f);
    offset = 10 + tagSize;
  }

  const bitratesV1L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
  const bitratesV2L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
  const sampleRatesV1 = [44100, 48000, 32000, 0];
  const sampleRatesV2 = [22050, 24000, 16000, 0];

  let totalSec = 0;
  let frames = 0;
  while (offset + 4 < buf.length && frames < 4000) {
    if (buf[offset] === 0xff && (buf[offset + 1] & 0xe0) === 0xe0) {
      const versionBits = (buf[offset + 1] >> 3) & 0x03;
      const brIdx = (buf[offset + 2] >> 4) & 0x0f;
      const srIdx = (buf[offset + 2] >> 2) & 0x03;
      const padding = (buf[offset + 2] >> 1) & 0x01;
      const isV1 = versionBits === 3;
      const kbps = isV1 ? bitratesV1L3[brIdx] : bitratesV2L3[brIdx];
      const sr = isV1 ? sampleRatesV1[srIdx] : sampleRatesV2[srIdx];
      if (kbps > 0 && sr > 0) {
        const samplesPerFrame = isV1 ? 1152 : 576;
        const frameLen = Math.floor(((samplesPerFrame / 8) * kbps * 1000) / sr) + padding;
        if (frameLen >= 24 && offset + frameLen <= buf.length) {
          totalSec += samplesPerFrame / sr;
          offset += frameLen;
          frames++;
          continue;
        }
      }
    }
    offset++;
  }

  if (totalSec >= 0.8 && totalSec <= 45) {
    return Number(totalSec.toFixed(2));
  }
  const words = script.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2.2, Number((words / 2.6).toFixed(2)));
}

function buildSyntheticEnvelope(bars = 36): number[] {
  return Array.from({ length: bars }, (_, i) =>
    Number((0.35 + 0.55 * Math.abs(Math.sin(i * 0.72 + 0.4))).toFixed(2))
  );
}

/**
 * 4-Tier Unbreakable Free Neural Voiceover Router:
 * 1. Gemini Neural TTS (24kHz PCM WAV -> silence-trimmed & stitched into 1 continuous master WAV)
 * 2. Groq Orpheus Neural TTS (24kHz WAV)
 * 3. TikTok / ByteDance Neural Narrator TTS (zero-key, zero-quota crisp MP3)
 * 4. Google Neural TTS (zero-key, zero-quota MP3 safety net)
 */
export async function synthesizeNeuralVoiceover(
  text: string,
  voiceName: VoiceName,
  apiKey: string,
  groqApiKey = ''
): Promise<{
  audioUrl: string;
  pcm: Buffer | null;
  sampleRate: number;
  durationSec: number;
  wordTimings: WordTiming[];
  audioEnvelope: number[];
} | null> {
  const cleaned = sanitizeSpokenScript(text);
  if (!cleaned) return null;

  // TIER 1: Gemini Neural TTS (24kHz WAV)
  if (apiKey) {
    const ttsModels = [
      'gemini-2.5-flash-preview-tts',
      'gemini-3.8-flash-lite-tts',
      'gemini-3.1-flash-tts-preview',
      'gemini-3.8-flash-tts',
    ];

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
            contents: [{ parts: [{ text: cleaned }] }],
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
        // Try next Gemini TTS model
      } finally {
        clearTimeout(timer);
      }
    }
  }

  // TIER 2: Groq Orpheus Neural TTS (24kHz WAV)
  if (groqApiKey) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const orpheusVoice =
        voiceName === 'Charon' || voiceName === 'Fenrir'
          ? 'daniel'
          : voiceName === 'Puck'
            ? 'troy'
            : 'hannah';
      const res = await fetch('https://api.groq.com/openai/v1/audio/speech', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${groqApiKey}`,
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: 'canopylabs/orpheus-v1-english',
          input: cleaned,
          voice: orpheusVoice,
          response_format: 'wav',
        }),
      });
      if (res.ok) {
        const rawBuf = Buffer.from(await res.arrayBuffer());
        if (rawBuf.length > 2000) {
          const analyzed = analyzeAndTrimWav(rawBuf, 'audio/wav', cleaned);
          const id = mediaCache.putAudio(analyzed.buf, 'audio/wav');
          return {
            audioUrl: `/api/media/audio/${id}.wav`,
            pcm: analyzed.pcm,
            sampleRate: analyzed.sampleRate,
            durationSec: analyzed.durationSec,
            wordTimings: analyzed.wordTimings,
            audioEnvelope: analyzed.audioEnvelope,
          };
        }
      }
    } catch {
      // Fall through to Tier 3
    } finally {
      clearTimeout(timer);
    }
  }

  // TIER 3: TikTok / ByteDance Neural Narrator TTS (100% Free, Zero Key, Zero Daily Quota!)
  {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const tkVoice =
        voiceName === 'Charon' || voiceName === 'Fenrir'
          ? 'en_uk_001'
          : voiceName === 'Puck'
            ? 'en_us_006'
            : 'en_us_001';
      const res = await fetch('https://tiktok-tts.weilnet.workers.dev/api/generation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ text: cleaned.slice(0, 290), voice: tkVoice }),
      });
      if (res.ok) {
        const data = (await res.json()) as { success?: boolean; data?: string };
        if (data.success && data.data) {
          const mp3Buf = Buffer.from(data.data, 'base64');
          if (mp3Buf.length > 1500) {
            const dur = estimateMp3DurationSec(mp3Buf, cleaned);
            const id = mediaCache.putAudio(mp3Buf, 'audio/mpeg');
            return {
              audioUrl: `/api/media/audio/${id}.mp3`,
              pcm: null,
              sampleRate: 24000,
              durationSec: dur,
              wordTimings: computeWordTimings(cleaned, 0.08, Math.max(0.6, dur - 0.12)),
              audioEnvelope: buildSyntheticEnvelope(36),
            };
          }
        }
      }
    } catch {
      // Fall through to Tier 4
    } finally {
      clearTimeout(timer);
    }
  }

  // TIER 4: Google Translate Neural TTS (Zero-Key Final Safety Net)
  {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const q = encodeURIComponent(cleaned.slice(0, 195));
      const res = await fetch(
        `https://translate.google.com/translate_tts?ie=UTF-8&q=${q}&tl=en&client=tw-ob`,
        {
          headers: { 'User-Agent': 'Mozilla/5.0' },
          signal: controller.signal,
        }
      );
      if (res.ok) {
        const mp3Buf = Buffer.from(await res.arrayBuffer());
        if (mp3Buf.length > 1200) {
          const dur = estimateMp3DurationSec(mp3Buf, cleaned);
          const id = mediaCache.putAudio(mp3Buf, 'audio/mpeg');
          return {
            audioUrl: `/api/media/audio/${id}.mp3`,
            pcm: null,
            sampleRate: 24000,
            durationSec: dur,
            wordTimings: computeWordTimings(cleaned, 0.08, Math.max(0.6, dur - 0.12)),
            audioEnvelope: buildSyntheticEnvelope(36),
          };
        }
      }
    } catch {
      // All TTS providers failed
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
  const enableVoice = options?.enableAiVoice !== false;
  // STRICT ZERO-STOCK-IMAGE RULE: Only fetch web photography when the user explicitly selects 'cinematic-explainer'.
  // Default 'three-3d-animation' renders 100% pure real-time 60fps Three.js PBR + UnrealBloom 3D VFX graphics!
  const needsImages = storyboard.templateId === 'cinematic-explainer';
  const usedUrls = new Set<string>();
  let imagesResolved = 0;
  let voiceGenerated = false;

  // Step 1: Resolve 2 distinct verified visual shots per scene so documentary mode cuts cleanly between real angles!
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

      // Ensure 2 distinct queries so multi-shot cinema cuts stay 100% on real photography (zero random sci-fi globes!)
      if (shotQueries.length < 2 && shotQueries[0]) {
        shotQueries.push(`${shotQueries[0]} ${storyboard.title.split(/\s+/).slice(0, 2).join(' ')}`.trim());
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
        const cleanScript = sc.voiceoverScript ? sanitizeSpokenScript(sc.voiceoverScript) : '';
        if (!enableVoice || !cleanScript) {
          return { scene: { ...sc, voiceoverScript: cleanScript }, pcmInfo: null };
        }
        const tts = await synthesizeNeuralVoiceover(
          cleanScript,
          storyboard.voiceName || 'Kore',
          config.geminiApiKey,
          config.groqApiKey
        );
        if (!tts) return { scene: { ...sc, voiceoverScript: cleanScript }, pcmInfo: null };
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
            voiceoverScript: cleanScript,
            voiceoverAudioUrl: tts.audioUrl,
            wordTimings: shiftedTimings,
            audioEnvelope: tts.audioEnvelope,
            durationSec: exactDurationSec,
          },
          pcmInfo: tts.pcm ? { pcm: tts.pcm, sampleRate: tts.sampleRate } : null,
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
