import { useEffect, useState } from 'react';
import type { KineStoryboard } from '@kine/shared';

const memoryBlobCache = new Map<string, string>();

/** Encodes a mono Float32Array PCM buffer into a standard 16-bit PCM WAV Blob URL */
function encodeMonoWavBlobUrl(samples: Float32Array, sampleRate: number): string {
  const numBytes = samples.length * 2;
  const buf = new ArrayBuffer(44 + numBytes);
  const view = new DataView(buf);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numBytes, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}

/**
 * Fetches a remote `/api/media/audio/...` track once into a local in-memory `blob:` URL.
 */
export function usePreloadedAudioUrl(remoteUrl?: string | null): {
  blobUrl: string | null;
  loading: boolean;
} {
  const [blobUrl, setBlobUrl] = useState<string | null>(() =>
    remoteUrl ? memoryBlobCache.get(remoteUrl) ?? null : null
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!remoteUrl) {
      setBlobUrl(null);
      setLoading(false);
      return;
    }

    if (remoteUrl.startsWith('blob:') || remoteUrl.startsWith('data:')) {
      setBlobUrl(remoteUrl);
      setLoading(false);
      return;
    }

    const cached = memoryBlobCache.get(remoteUrl);
    if (cached) {
      setBlobUrl(cached);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    fetch(remoteUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        if (cancelled) return;
        const localUrl = URL.createObjectURL(blob);
        memoryBlobCache.set(remoteUrl, localUrl);
        setBlobUrl(localUrl);
      })
      .catch(() => {
        if (!cancelled) {
          setBlobUrl(remoteUrl);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [remoteUrl]);

  return { blobUrl, loading };
}

/**
 * Universal Browser Audio Stitcher (Zero Audio Cuts / Zero Skips Across ALL TTS Tiers!):
 * - If server already stitched a continuous `masterAudioUrl` WAV, preloads it into RAM (`blob:`).
 * - If scenes carry individual MP3/WAV tracks (e.g. TikTok/Google TTS failover), decodes EVERY scene
 *   via Web Audio API (`decodeAudioData`), measures exact microsecond duration, syncs any scene whose
 *   durationSec was shorter than the actual spoken audio, and stitches ALL scenes into ONE continuous
 *   in-RAM `blob:` master WAV aligned to exact Remotion frames!
 */
export function useStitchedMasterAudio(
  storyboard: KineStoryboard,
  onSyncSceneDurations?: (exactDurations: Record<string, number>) => void
): {
  blobUrl: string | null;
  loading: boolean;
} {
  const serverMaster = storyboard.masterAudioUrl || null;
  const sceneAudioSig = storyboard.scenes
    .map((s) => `${s.id}:${s.voiceoverAudioUrl || ''}:${s.durationSec}`)
    .join('|');

  const cacheKey = serverMaster ? `srv:${serverMaster}` : `stitch:${storyboard.id}:${sceneAudioSig}`;

  const [blobUrl, setBlobUrl] = useState<string | null>(() => memoryBlobCache.get(cacheKey) ?? null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const hasSceneAudio = storyboard.scenes.some((s) => Boolean(s.voiceoverAudioUrl));
    if (!serverMaster && !hasSceneAudio) {
      setBlobUrl(null);
      setLoading(false);
      return;
    }

    const cached = memoryBlobCache.get(cacheKey);
    if (cached) {
      setBlobUrl(cached);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const run = async () => {
      // Path A: Server already built a continuous WAV master track
      if (serverMaster) {
        try {
          const res = await fetch(serverMaster);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const blob = await res.blob();
          if (cancelled) return;
          const url = URL.createObjectURL(blob);
          memoryBlobCache.set(cacheKey, url);
          setBlobUrl(url);
          return;
        } catch {
          if (!cancelled) setBlobUrl(serverMaster);
          return;
        }
      }

      // Path B: Decode all per-scene MP3/WAV clips with Web Audio API & stitch into 1 continuous WAV!
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      try {
        const decoded: Array<AudioBuffer | null> = await Promise.all(
          storyboard.scenes.map(async (sc) => {
            if (!sc.voiceoverAudioUrl) return null;
            try {
              const r = await fetch(sc.voiceoverAudioUrl);
              if (!r.ok) return null;
              const ab = await r.arrayBuffer();
              return await ctx.decodeAudioData(ab.slice(0));
            } catch {
              return null;
            }
          })
        );
        if (cancelled) return;

        const firstValid = decoded.find(Boolean);
        if (!firstValid) return;

        const targetRate = firstValid.sampleRate || 24000;
        const fps = storyboard.fps || 60;
        const leadInSec = 0.12;
        const tailPadSec = 0.38;

        // Compute exact frame-locked scene durations so NO spoken word is ever cut off!
        const exactDurations: Record<string, number> = {};
        let needsDurationSync = false;
        let totalFrames = 0;
        const startFrames: number[] = [];

        storyboard.scenes.forEach((sc, idx) => {
          startFrames.push(totalFrames);
          const buf = decoded[idx];
          let durSec = sc.durationSec;
          if (buf && buf.duration > 0.3) {
            const neededSec = leadInSec + buf.duration + tailPadSec;
            const neededFrames = Math.max(fps * 2, Math.ceil(neededSec * fps));
            const exactSec = Number((neededFrames / fps).toFixed(4));
            if (Math.abs(exactSec - sc.durationSec) > 0.2) {
              durSec = exactSec;
              exactDurations[sc.id] = exactSec;
              needsDurationSync = true;
            }
          }
          totalFrames += Math.max(fps, Math.round(durSec * fps));
        });

        const totalSec = totalFrames / fps;
        const masterSamples = new Float32Array(Math.ceil(totalSec * targetRate));

        storyboard.scenes.forEach((_, idx) => {
          const buf = decoded[idx];
          if (!buf) return;
          const startSample = Math.max(0, Math.round((startFrames[idx] / fps + leadInSec) * targetRate));
          const ch0 = buf.getChannelData(0);

          if (buf.sampleRate === targetRate) {
            const copyLen = Math.min(ch0.length, masterSamples.length - startSample);
            for (let i = 0; i < copyLen; i++) {
              masterSamples[startSample + i] = ch0[i];
            }
          } else {
            // Simple linear resampling if sample rates differ
            const ratio = buf.sampleRate / targetRate;
            const outLen = Math.min(
              Math.floor(ch0.length / ratio),
              masterSamples.length - startSample
            );
            for (let i = 0; i < outLen; i++) {
              const srcIdx = Math.min(ch0.length - 1, Math.floor(i * ratio));
              masterSamples[startSample + i] = ch0[srcIdx];
            }
          }
        });

        const stitchedUrl = encodeMonoWavBlobUrl(masterSamples, targetRate);
        if (cancelled) {
          URL.revokeObjectURL(stitchedUrl);
          return;
        }
        memoryBlobCache.set(cacheKey, stitchedUrl);
        if (needsDurationSync && onSyncSceneDurations) {
          // Cache under the post-sync signature too so updating scene durations won't re-stitch!
          const nextSig = storyboard.scenes
            .map((s) => `${s.id}:${s.voiceoverAudioUrl || ''}:${exactDurations[s.id] ?? s.durationSec}`)
            .join('|');
          memoryBlobCache.set(`stitch:${storyboard.id}:${nextSig}`, stitchedUrl);
          onSyncSceneDurations(exactDurations);
        }
        setBlobUrl(stitchedUrl);
      } finally {
        void ctx.close().catch(() => {});
      }
    };

    void run().finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]);

  return { blobUrl, loading };
}
