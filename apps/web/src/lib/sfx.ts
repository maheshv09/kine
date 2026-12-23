// Lightweight in-memory PCM WAV synthesizer for micro-SFX and warm documentary ambient music
// Zero external audio asset fetches — works 100% offline & inside @remotion/web-renderer MP4 exports

import type { MusicMood } from '@kine/shared';

function encodeMonoWav(samples: Float32Array, sampleRate: number): string {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

let cachedPopUri: string | null = null;
let cachedWhooshUri: string | null = null;
const ambientCache = new Map<string, string>();

/** Crisp tactile Dieter Rams / Apple-style subtle UI click-pop (120ms) */
export function getMicroPopSfxUri(): string {
  if (cachedPopUri) return cachedPopUri;
  const sampleRate = 22050;
  const duration = 0.12;
  const length = Math.floor(sampleRate * duration);
  const samples = new Float32Array(length);

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const freq = 520 - 240 * (t / duration);
    const env = Math.exp(-t * 36) * Math.min(1, t / 0.004);
    samples[i] = Math.sin(2 * Math.PI * freq * t) * env * 0.25;
  }
  cachedPopUri = encodeMonoWav(samples, sampleRate);
  return cachedPopUri;
}

/** Airy editorial transition swoosh (280ms) */
export function getSoftWhooshSfxUri(): string {
  if (cachedWhooshUri) return cachedWhooshUri;
  const sampleRate = 22050;
  const duration = 0.28;
  const length = Math.floor(sampleRate * duration);
  const samples = new Float32Array(length);

  let lp = 0;
  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const progress = t / duration;
    const env = Math.sin(Math.PI * progress) * Math.exp(-progress * 1.2);
    const noise = Math.sin(i * 12.9898) * 43758.5453;
    const white = (noise - Math.floor(noise)) * 2 - 1;
    lp = lp * 0.9 + white * 0.1;
    const tone = Math.sin(2 * Math.PI * (200 + 160 * progress) * t) * 0.12;
    samples[i] = (lp * 0.22 + tone) * env * 0.3;
  }
  cachedWhooshUri = encodeMonoWav(samples, sampleRate);
  return cachedWhooshUri;
}

/**
 * Warm, lush 12-second loopable documentary ambient soundtrack pad (zero harsh edges).
 * Designed to sit gently under neural voiceover narration like Vox / Netflix explainers.
 */
export function getAmbientMusicUri(mood: MusicMood = 'cinematic'): string | null {
  if (mood === 'none') return null;
  if (ambientCache.has(mood)) return ambientCache.get(mood)!;

  const sampleRate = 16000;
  const duration = 12.0; // Seamless 4-chord x 3-second progression
  const totalSamples = Math.floor(sampleRate * duration);
  const samples = new Float32Array(totalSamples);

  // Chord progressions in Hz (warm open voicings)
  const progressions: Record<Exclude<MusicMood, 'none'>, number[][]> = {
    cinematic: [
      [130.81, 196.0, 246.94, 293.66], // Cmaj9
      [110.0, 164.81, 220.0, 246.94],  // Am9
      [87.31, 130.81, 174.61, 220.0],  // Fmaj7
      [98.0, 146.83, 196.0, 246.94],   // G6
    ],
    calm: [
      [146.83, 220.0, 277.18, 329.63], // Dmaj9
      [123.47, 185.0, 246.94, 293.66], // Bm7
      [98.0, 146.83, 196.0, 246.94],   // Gmaj7
      [110.0, 164.81, 220.0, 277.18],  // A6
    ],
    upbeat: [
      [130.81, 164.81, 196.0, 293.66], // Cadd9
      [98.0, 146.83, 196.0, 246.94],   // G
      [110.0, 164.81, 220.0, 261.63],  // Am7
      [87.31, 130.81, 174.61, 261.63], // Fadd9
    ],
    dramatic: [
      [110.0, 164.81, 196.0, 261.63],  // Am7
      [87.31, 130.81, 174.61, 220.0],  // Fmaj7
      [98.0, 146.83, 196.0, 233.08],   // Gm
      [82.41, 123.47, 164.81, 246.94], // Em
    ],
  };

  const chords = progressions[mood] || progressions.cinematic;
  const chordDur = duration / chords.length;
  const pulseBpm = mood === 'upbeat' ? 100 : mood === 'dramatic' ? 80 : 60;
  const pulseHz = pulseBpm / 60;

  let lp = 0;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const chordFloat = t / chordDur;
    const cIdx = Math.floor(chordFloat) % chords.length;
    const nextIdx = (cIdx + 1) % chords.length;
    const localPos = chordFloat - Math.floor(chordFloat);

    // Smooth crossfade during last 18% of each chord for zero clicks
    const xfade = localPos > 0.82 ? (localPos - 0.82) / 0.18 : 0;
    const curChord = chords[cIdx];
    const nextChord = chords[nextIdx];

    let pad = 0;
    for (let n = 0; n < curChord.length; n++) {
      const f1 = curChord[n];
      const f2 = nextChord[n];
      // Warm detuned chorus voices
      const v1 =
        Math.sin(2 * Math.PI * f1 * t) * 0.65 +
        Math.sin(2 * Math.PI * (f1 * 1.003) * t + 0.4) * 0.25 +
        Math.sin(2 * Math.PI * (f1 * 2) * t) * 0.08;
      const v2 =
        Math.sin(2 * Math.PI * f2 * t) * 0.65 +
        Math.sin(2 * Math.PI * (f2 * 1.003) * t + 0.4) * 0.25 +
        Math.sin(2 * Math.PI * (f2 * 2) * t) * 0.08;
      pad += v1 * (1 - xfade) + v2 * xfade;
    }

    // Gentle breathing LFO swell + subtle soft electric piano pluck on chord change
    const lfo = 0.78 + 0.22 * Math.sin(2 * Math.PI * (pulseHz * 0.5) * t);
    const chimeEnv = Math.exp(-localPos * 4.5);
    const chimeFreq = curChord[curChord.length - 1] * 2;
    const chime = Math.sin(2 * Math.PI * chimeFreq * t) * chimeEnv * 0.11;

    // Seamless loop fade at very start & end
    const loopFade = Math.min(1, t / 0.25, (duration - t) / 0.25);

    const raw = (pad * 0.12 * lfo + chime) * loopFade;
    lp = lp * 0.72 + raw * 0.28; // Warm analog low-pass filter
    samples[i] = lp;
  }

  const uri = encodeMonoWav(samples, sampleRate);
  ambientCache.set(mood, uri);
  return uri;
}
