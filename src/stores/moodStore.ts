import { create } from "zustand";

import type { MoodId } from "@/constants/moods";
import { readCache, writeCache } from "@/lib/offline/listCache";
import {
  enqueue as enqueueMoodLog,
  getQueue as getMoodQueue,
  type QueuedMoodLog,
} from "@/lib/offline/moodQueue";
import { getTodayMoodLogs, logMood, type MoodLog } from "@/lib/supabase/moods";
import { useAuthStore } from "@/stores/authStore";

const MOOD_CACHE_KEY = "antar_mood_cache";

function startOfTodayMs(): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/**
 * Builds the boot list from cached server rows UNION the pending queue, today
 * only, de-duped (server by id, pending by localId — collision-free since a
 * localId is never a server UUID) and sorted newest-first so pending items land
 * in their correct chronological position, not jammed at an edge.
 */
function mergeMoodLogs(
  cached: MoodLog[],
  queued: QueuedMoodLog[],
  userId: string,
): MoodLog[] {
  const todayStart = startOfTodayMs();
  const serverToday = cached.filter(
    (l) => new Date(l.created_at).getTime() >= todayStart,
  );
  const seen = new Set(serverToday.map((l) => l.id));
  const pending: MoodLog[] = queued
    .filter((q) => new Date(q.created_at).getTime() >= todayStart)
    .filter((q) => !seen.has(q.localId))
    .map((q) => ({
      id: q.localId,
      user_id: userId,
      mood_id: q.mood_id,
      note: q.note,
      photo_url: null,
      completed_actions: q.completed_actions,
      created_at: q.created_at,
      pending: true,
    }));
  return [...serverToday, ...pending].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
}

interface MoodState {
  todayLogs: MoodLog[];
  isLoading: boolean;
  // One-time mood carried from the home "Journal" action into the journal
  // screen. Consume-once (cleared on read) so it never pre-fills a later or
  // direct journal visit — no sticky carry-over.
  pendingJournalMood: MoodId | null;
  hydrate: () => Promise<void>;
  fetchTodayLogs: () => Promise<void>;
  addLog: (
    moodId: MoodId,
    note?: string | null,
    completedActions?: string[],
    isOffline?: boolean,
  ) => Promise<{ error: unknown }>;
  getDominantMood: () => MoodId | null;
  setPendingJournalMood: (moodId: MoodId | null) => void;
  consumePendingJournalMood: () => MoodId | null;
}

export const useMoodStore = create<MoodState>((set, get) => ({
  todayLogs: [],
  isLoading: false,
  pendingJournalMood: null,

  setPendingJournalMood: (moodId) => set({ pendingJournalMood: moodId }),

  // Returns the carried mood and clears it in the same call (consume-once).
  consumePendingJournalMood: () => {
    const moodId = get().pendingJournalMood;
    if (moodId !== null) set({ pendingJournalMood: null });
    return moodId;
  },

  // Seed from cache ∪ pending queue (today only) so the home list shows the
  // last-known check-ins instantly — and survives a cold restart while offline,
  // including unsynced ones — before the network fetch resolves. No-op if live
  // data is already present (never clobber a fresher in-memory list).
  hydrate: async () => {
    if (get().todayLogs.length > 0) return;
    const userId = useAuthStore.getState().user?.id ?? "";
    const [cached, queued] = await Promise.all([
      readCache<MoodLog>(MOOD_CACHE_KEY),
      getMoodQueue(),
    ]);
    const merged = mergeMoodLogs(cached, queued, userId);
    if (merged.length > 0) set({ todayLogs: merged });
  },

  fetchTodayLogs: async () => {
    const userId = useAuthStore.getState().user?.id;
    if (!userId) return;
    // Only show the skeleton on a cold (empty) load — a refresh over a
    // hydrated/cached list paints silently.
    if (get().todayLogs.length === 0) set({ isLoading: true });
    const { logs, error } = await getTodayMoodLogs(userId);
    if (error) {
      // Keep the hydrated/cached list rather than wiping it to [] on a failed
      // (e.g. offline) fetch.
      set({ isLoading: false });
      return;
    }
    set({ todayLogs: logs, isLoading: false });
    // Best-effort cache write; never blocks or breaks the fetch.
    void writeCache(MOOD_CACHE_KEY, logs);
  },

  addLog: async (moodId, note, completedActions, isOffline) => {
    const userId = useAuthStore.getState().user?.id;
    if (!userId) return { error: new Error("No user logged in") };

    // Offline: persist to the local queue and show it optimistically as
    // pending. syncManager writes it to Supabase when the connection returns.
    // `isOffline` comes from the shared useIsOffline selector, which treats the
    // unknown/cold-launch window as offline — so a save there is queued rather
    // than risking a blocking online write that would drop the mood. A
    // genuinely-online item just syncs on the next drain.
    if (isOffline) {
      const createdAt = new Date().toISOString();
      const queued = await enqueueMoodLog({
        mood_id: moodId,
        note: note ?? null,
        completed_actions: completedActions ?? [],
        created_at: createdAt,
      });
      const optimistic: MoodLog = {
        id: queued.localId,
        user_id: userId,
        mood_id: moodId,
        note: note ?? null,
        photo_url: null,
        completed_actions: completedActions ?? [],
        created_at: createdAt,
        pending: true,
      };
      set((s) => ({ todayLogs: [optimistic, ...s.todayLogs] }));
      return { error: null };
    }

    // Online: existing flow — write through to Supabase, prepend on success.
    const { log, error } = await logMood(
      userId,
      moodId,
      note,
      completedActions,
    );
    if (!error && log) {
      // Optimistically prepend to the list so home updates immediately.
      set((s) => ({ todayLogs: [log, ...s.todayLogs] }));
    }
    return { error };
  },

  getDominantMood: () => {
    const counts: Record<string, number> = {};
    for (const l of get().todayLogs) {
      counts[l.mood_id] = (counts[l.mood_id] || 0) + 1;
    }
    let max = 0;
    let dominant: MoodId | null = null;
    for (const [moodId, count] of Object.entries(counts)) {
      if (count > max) {
        max = count;
        dominant = moodId as MoodId;
      }
    }
    return dominant;
  },
}));
