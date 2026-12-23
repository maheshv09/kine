import crypto from 'node:crypto';

interface CacheEntry {
  buf: Buffer;
  mime: string;
  size: number;
  createdAt: number;
}

class BoundedMediaCache {
  private map = new Map<string, CacheEntry>();
  private totalBytes = 0;
  private readonly maxBytes: number;
  private readonly maxItems: number;

  constructor(maxBytes = 75 * 1024 * 1024, maxItems = 150) {
    this.maxBytes = maxBytes;
    this.maxItems = maxItems;
  }

  set(key: string, buf: Buffer, mime: string): void {
    if (this.map.has(key)) {
      const existing = this.map.get(key)!;
      this.totalBytes -= existing.size;
      this.map.delete(key);
    }

    this.map.set(key, {
      buf,
      mime,
      size: buf.length,
      createdAt: Date.now(),
    });
    this.totalBytes += buf.length;

    while (this.totalBytes > this.maxBytes || this.map.size > this.maxItems) {
      const oldestKey = this.map.keys().next().value;
      if (!oldestKey) break;
      const oldest = this.map.get(oldestKey)!;
      this.totalBytes -= oldest.size;
      this.map.delete(oldestKey);
    }
  }

  putAudio(buf: Buffer, mime = 'audio/wav'): string {
    const id = `${Date.now().toString(36)}-${crypto.randomBytes(5).toString('hex')}`;
    this.set(`audio:${id}`, buf, mime);
    return id;
  }

  get(key: string): CacheEntry | undefined {
    const item = this.map.get(key);
    if (!item) return undefined;
    // Refresh LRU order
    this.map.delete(key);
    this.map.set(key, item);
    return item;
  }
}

export const mediaCache = new BoundedMediaCache();
