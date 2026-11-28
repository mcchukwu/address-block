export interface RecentCache<T> {
  get: (key: string) => T | undefined;
  set: (key: string, value: T) => void;
  size: () => number;
}

/** A small LRU cache. Re-reading a key promotes it above older entries. */
export function createRecentCache<T>(limit: number): RecentCache<T> {
  const entries = new Map<string, T>();
  const capacity = Math.max(1, limit);

  return {
    get: (key) => {
      const value = entries.get(key);
      if (value === undefined) {
        return undefined;
      }
      entries.delete(key);
      entries.set(key, value);
      return value;
    },
    set: (key, value) => {
      entries.delete(key);
      entries.set(key, value);
      while (entries.size > capacity) {
        const oldest = entries.keys().next().value;
        if (oldest === undefined) {
          break;
        }
        entries.delete(oldest);
      }
    },
    size: () => entries.size,
  };
}
