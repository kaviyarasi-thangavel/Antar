import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Last-known server rows for a list, cached so the screen can paint instantly
 * (and offline) before — or instead of — a network fetch. Shared by the mood
 * and journal stores; each passes its own key. Reads/writes are fully guarded:
 * a cache failure must never break the fetch that triggered it or crash a screen.
 */

const MAX_CACHED = 50;

/** Reads a cached list. Missing/corrupt cache → empty list, never throws. */
export async function readCache<T>(key: string): Promise<T[]> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

/**
 * Writes a list to the cache, capped to the newest `MAX_CACHED`. Rows are
 * expected newest-first (both fetches order created_at desc). Swallows all
 * errors — a cache write must never break the fetch.
 */
export async function writeCache<T>(key: string, rows: T[]): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(rows.slice(0, MAX_CACHED)));
  } catch {
    // Intentionally ignored — caching is best-effort.
  }
}
