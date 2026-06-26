/**
 * LRU Cache — simple in-memory implementation.
 * Used to cache corpus generation results per mode+params.
 * No external dependency needed.
 */

interface CacheEntry<V> {
  value: V;
  lastUsed: number;
}

export class LRUCache<K, V> {
  private cache = new Map<K, CacheEntry<V>>();
  private readonly maxSize: number;

  constructor(maxSize = 100) {
    this.maxSize = maxSize;
  }

  get(key: K): V | undefined {
    const entry = this.cache.get(key);
    if (!entry) return undefined;
    entry.lastUsed = Date.now();
    return entry.value;
  }

  set(key: K, value: V): void {
    if (this.cache.size >= this.maxSize) {
      // Evict least recently used
      let lruKey: K | undefined;
      let lruTime = Infinity;
      for (const [k, entry] of this.cache.entries()) {
        if (entry.lastUsed < lruTime) {
          lruTime = entry.lastUsed;
          lruKey = k;
        }
      }
      if (lruKey !== undefined) this.cache.delete(lruKey);
    }
    this.cache.set(key, { value, lastUsed: Date.now() });
  }

  has(key: K): boolean {
    return this.cache.has(key);
  }

  delete(key: K): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  get size(): number {
    return this.cache.size;
  }
}
