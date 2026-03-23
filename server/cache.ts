interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

class MemoryCache {
  private store = new Map<string, CacheEntry<any>>();
  private cleanupInterval: ReturnType<typeof setInterval>;

  constructor() {
    this.cleanupInterval = setInterval(() => this.cleanup(), 60_000);
  }

  get<T>(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.data as T;
  }

  set<T>(key: string, data: T, ttlMs: number): void {
    this.store.set(key, { data, expiresAt: Date.now() + ttlMs });
  }

  invalidate(key: string): void {
    this.store.delete(key);
  }

  invalidatePattern(pattern: string): void {
    for (const key of this.store.keys()) {
      if (key.includes(pattern)) {
        this.store.delete(key);
      }
    }
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (now > entry.expiresAt) {
        this.store.delete(key);
      }
    }
  }

  stats(): { entries: number; keys: string[] } {
    return { entries: this.store.size, keys: Array.from(this.store.keys()) };
  }
}

export const cache = new MemoryCache();

export const CACHE_TTL = {
  PUBLIC_PROJECTS: 2 * 60 * 1000,
  PUBLIC_MA: 2 * 60 * 1000,
  SHARED_DOCUMENT: 60 * 1000,
  SHARED_FOLDER: 60 * 1000,
  PROJECT_ROOM_SHARE: 60 * 1000,
} as const;

export const CACHE_KEYS = {
  PUBLIC_PROJECTS: "public:projects",
  PUBLIC_MA: "public:ma",
  sharedDocument: (shareId: string) => `doc:share:${shareId}`,
  sharedFolder: (shareId: string) => `folder:share:${shareId}`,
  projectRoomShare: (shareId: string) => `room:share:${shareId}`,
} as const;
