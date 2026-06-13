import { create } from "zustand";

import type { MoodId } from "@/constants/moods";
import { readCache, writeCache } from "@/lib/offline/listCache";
import {
  enqueue as enqueueJournalEntry,
  getQueue as getJournalQueue,
  removeFromQueue as removeFromJournalQueue,
  type QueuedJournalEntry,
} from "@/lib/offline/journalQueue";
import {
  createEntry,
  deleteEntry as deleteEntryRemote,
  getEntries,
  type JournalEntry,
} from "@/lib/supabase/journal";
import { useAuthStore } from "@/stores/authStore";

const JOURNAL_CACHE_KEY = "antar_journal_cache";

/**
 * Builds the boot list from cached server rows UNION the pending queue, de-duped
 * (server by id, pending by localId — collision-free since a localId is never a
 * server UUID) and sorted newest-first so pending items land in their correct
 * chronological position, not jammed at an edge.
 */
function mergeJournalEntries(
  cached: JournalEntry[],
  queued: QueuedJournalEntry[],
  userId: string,
): JournalEntry[] {
  const seen = new Set(cached.map((e) => e.id));
  const pending: JournalEntry[] = queued
    .filter((q) => !seen.has(q.localId))
    .map((q) => ({
      id: q.localId,
      user_id: userId,
      content: q.content,
      mood_id: q.mood_id,
      emotion_tags: [],
      image_url: null,
      voice_memo_url: null,
      created_at: q.created_at,
      updated_at: q.created_at,
      pending: true,
    }));
  return [...cached, ...pending].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
}

interface JournalState {
  entries: JournalEntry[];
  isLoading: boolean;
  hydrate: () => Promise<void>;
  fetchEntries: () => Promise<void>;
  addEntry: (
    content: string,
    moodId: MoodId | null,
    isOffline?: boolean,
  ) => Promise<{ error: unknown }>;
  deleteEntry: (id: string) => Promise<{ error: unknown }>;
}

export const useJournalStore = create<JournalState>((set, get) => ({
  // Starts true so the screen shows its skeleton until the first load resolves.
  entries: [],
  isLoading: true,

  // Seed from cache ∪ pending queue so the reflections log shows the last-known
  // entries instantly — and survives a cold restart while offline, including
  // unsynced ones — before the network fetch resolves. No-op if live data is
  // already present (never clobber a fresher in-memory list).
  hydrate: async () => {
    if (get().entries.length > 0) return;
    const userId = useAuthStore.getState().user?.id ?? "";
    const [cached, queued] = await Promise.all([
      readCache<JournalEntry>(JOURNAL_CACHE_KEY),
      getJournalQueue(),
    ]);
    const merged = mergeJournalEntries(cached, queued, userId);
    if (merged.length > 0) set({ entries: merged, isLoading: false });
  },

  fetchEntries: async () => {
    const userId = useAuthStore.getState().user?.id;
    if (!userId) return;
    // Only show the skeleton on a cold (empty) load — a refresh over a
    // hydrated/cached list paints silently.
    if (get().entries.length === 0) set({ isLoading: true });
    const { entries, error } = await getEntries(userId);
    if (error) {
      // Keep the hydrated/cached list rather than wiping it to [] on a failed
      // (e.g. offline) fetch.
      console.warn("[journal] load entries failed", error);
      set({ isLoading: false });
      return;
    }
    set({ entries, isLoading: false });
    // Best-effort cache write; never blocks or breaks the fetch.
    void writeCache(JOURNAL_CACHE_KEY, entries);
  },

  addEntry: async (content, moodId, isOffline) => {
    const userId = useAuthStore.getState().user?.id;
    if (!userId) return { error: new Error("No user logged in") };

    // Offline: persist to the local queue and show it optimistically as
    // pending. syncManager writes it to Supabase when the connection returns.
    // `isOffline` comes from the shared useIsOffline selector, which treats the
    // unknown/cold-launch window as offline — so a save there is queued rather
    // than risking a blocking online write that would drop the reflection.
    if (isOffline) {
      const createdAt = new Date().toISOString();
      const queued = await enqueueJournalEntry({
        content,
        mood_id: moodId,
        image_url: null,
        voice_memo_url: null,
        created_at: createdAt,
      });
      const optimistic: JournalEntry = {
        id: queued.localId,
        user_id: userId,
        content,
        mood_id: moodId,
        emotion_tags: [],
        image_url: null,
        voice_memo_url: null,
        created_at: createdAt,
        updated_at: createdAt,
        pending: true,
      };
      set((s) => ({ entries: [optimistic, ...s.entries] }));
      return { error: null };
    }

    // Online: existing flow — write through to Supabase, prepend on success.
    const { entry, error } = await createEntry(userId, {
      content,
      mood_id: moodId,
    });
    if (!error && entry) {
      set((s) => ({ entries: [entry, ...s.entries] }));
    }
    return { error };
  },

  deleteEntry: async (id) => {
    const entry = get().entries.find((e) => e.id === id);

    // Pending offline entry: its `id` IS the queue localId. Drop it from the
    // queue so it never syncs — otherwise a deleted offline entry would
    // reappear on the next drain. No server call (it has no server row yet).
    if (entry?.pending) {
      await removeFromJournalQueue(id);
      set((s) => ({ entries: s.entries.filter((e) => e.id !== id) }));
      return { error: null };
    }

    // Synced entry: delete the server row, then drop it locally on success.
    const { error } = await deleteEntryRemote(id);
    if (!error) {
      set((s) => ({ entries: s.entries.filter((e) => e.id !== id) }));
    }
    return { error };
  },
}));
