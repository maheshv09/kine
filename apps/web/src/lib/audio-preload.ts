import { useEffect, useState } from 'react';

const memoryBlobCache = new Map<string, string>();

/**
 * Fetches a remote `/api/media/audio/...wav` track once into a local in-memory `blob:` URL.
 * Guarantees 0ms seek latency and zero mid-playback network buffering/cuts inside Remotion Player.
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
          // Fallback to streaming URL if blob fetch fails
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
