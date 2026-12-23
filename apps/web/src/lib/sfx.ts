// Generates lightweight, crisp PCM WAV Data URIs purely in-memory
// Zero external audio asset fetches — works 100% offline & inside @remotion/web-renderer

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
  view.setUint32(16, 16, true); // PCM
  view.setUint16(20, 1, true); // Linear PCM
  view.setUint16(22, 1, true); // Mono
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

/** Crisp tactile Dieter Rams / Apple-style subtle UI click-pop (110ms) */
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
    samples[i] = Math.sin(2 * Math.PI * freq * t) * env * 0.28;
  }
  cachedPopUri = encodeMonoWav(samples, sampleRate);
  return cachedPopUri;
}

/** Airy editorial transition swoosh (220ms) */
export function getSoftWhooshSfxUri(): string {
  if (cachedWhooshUri) return cachedWhooshUri;
  const sampleRate = 22050;
  const duration = 0.24;
  const length = Math.floor(sampleRate * duration);
  const samples = new Float32Array(length);

  let lp = 0;
  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const progress = t / duration;
    // Soft bell envelope
    const env = Math.sin(Math.PI * progress) * Math.exp(-progress * 1.4);
    // Deterministic pseudo-noise + soft harmonic sweep
    const noise = Math.sin(i * 12.9898) * 43758.5453;
    const white = (noise - Math.floor(noise)) * 2 - 1;
    lp = lp * 0.88 + white * 0.12;
    const tone = Math.sin(2 * Math.PI * (240 + 180 * progress) * t) * 0.14;
    samples[i] = (lp * 0.24 + tone) * env * 0.35;
  }
  cachedWhooshUri = encodeMonoWav(samples, sampleRate);
  return cachedWhooshUri;
}
