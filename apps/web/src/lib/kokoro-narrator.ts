import type { KineStoryboard, WordTiming } from '@kine/shared';

/**
 * Kokoro-82M (Apache-2.0) neural narrator running 100% in the user's browser (WASM).
 * Human-grade English voice, ₹0 server cost, scales to any number of users.
 */
type KokoroModel = {
  generate: (
    text: string,
    opts: { voice: string; speed?: number }
  ) => Promise<{ audio: Float32Array; sampling_rate: number }>;
};

let modelPromise: Promise<KokoroModel> | null = null;
const LEAD_IN_SEC = 0.12;

function loadKokoro(): Promise<KokoroModel> {
  if (!modelPromise) {
    modelPromise = import('kokoro-js')
      .then(({ KokoroTTS }) =>
        KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
          dtype: 'q8',
          device: 'wasm',
        })
      )
      .then((m) => m as unknown as KokoroModel)
      .catch((err) => {
        modelPromise = null;
        throw err;
      });
  }
  return modelPromise;
}

function encodeWav(samples: Float32Array, sampleRate: number): string {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const w = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
  };
  w(0, 'RIFF');
  v.setUint32(4, 36 + samples.length * 2, true);
  w(8, 'WAVE');
  w(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, 'data');
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}

/** Trim leading/trailing silence so the stitcher's lead-in stays accurate. */
function trimSilence(a: Float32Array, rate: number): Float32Array {
  const thr = 0.005;
  let s = 0;
  let e = a.length - 1;
  while (s < e && Math.abs(a[s]) < thr) s++;
  while (e > s && Math.abs(a[e]) < thr) e--;
  const pad = Math.floor(rate * 0.04);
  return a.subarray(Math.max(0, s - pad), Math.min(a.length, e + pad));
}

function timingsFor(script: string, durSec: number): WordTiming[] {
  const words = script.split(/\s+/).filter(Boolean);
  const weights = words.map((w) => w.replace(/[^\p{L}\p{N}]/gu, '').length + 2 + (/[,;:]$/.test(w) ? 3 : 0) + (/[.!?]$/.test(w) ? 5 : 0));
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  return words.map((word, i) => {
    const startSec = LEAD_IN_SEC + (acc / total) * durSec;
    acc += weights[i];
    return { word, startSec: Number(startSec.toFixed(3)), endSec: Number((LEAD_IN_SEC + (acc / total) * durSec).toFixed(3)) };
  });
}

export function isKokoroEligible(storyboard: KineStoryboard): boolean {
  const scripts = storyboard.scenes.map((s) => s.voiceoverScript || '');
  return scripts.some(Boolean) && scripts.every((t) => !/[^\u0000-\u024F\u2000-\u206F\u20A0-\u20CF]/.test(t));
}

/** Re-narrates every scene with Kokoro. Returns null on any failure (caller keeps server voice). */
export async function narrateWithKokoro(
  storyboard: KineStoryboard,
  onProgress?: (done: number, total: number) => void,
  signal?: AbortSignal
): Promise<KineStoryboard | null> {
  try {
    const tts = await loadKokoro();
    const male = ['Charon', 'Fenrir', 'Puck'].includes(String(storyboard.voiceName));
    const voice = male ? 'am_michael' : 'af_heart';
    const scenes = [];
    for (let i = 0; i < storyboard.scenes.length; i++) {
      if (signal?.aborted) return null;
      const sc = storyboard.scenes[i];
      const text = (sc.voiceoverScript || '').trim();
      if (!text) {
        scenes.push(sc);
        continue;
      }
      const out = await tts.generate(text, { voice, speed: 1.0 });
      const audio = trimSilence(out.audio, out.sampling_rate);
      const dur = audio.length / out.sampling_rate;
      scenes.push({
        ...sc,
        voiceoverAudioUrl: encodeWav(audio, out.sampling_rate),
        wordTimings: timingsFor(text, dur),
        durationSec: Number(Math.max(sc.durationSec, LEAD_IN_SEC + dur + 0.38).toFixed(4)),
      });
      onProgress?.(i + 1, storyboard.scenes.length);
    }
    return { ...storyboard, masterAudioUrl: undefined, scenes };
  } catch (err) {
    console.warn('[kine] Kokoro narrator unavailable, keeping server voice', err);
    return null;
  }
}
