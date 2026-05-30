import { create } from "zustand";

import type { MoodId } from "@/constants/moods";
import { getTodayMoodLogs, logMood, type MoodLog } from "@/lib/supabase/moods";
import { useAuthStore } from "@/stores/authStore";

interface MoodState {
  todayLogs: MoodLog[];
  isLoading: boolean;
  fetchTodayLogs: () => Promise<void>;
  addLog: (
    moodId: MoodId,
    note?: string | null,
    completedActions?: string[],
  ) => Promise<{ error: unknown }>;
  getDominantMood: () => MoodId | null;
}

export const useMoodStore = create<MoodState>((set, get) => ({
  todayLogs: [],
  isLoading: false,

  fetchTodayLogs: async () => {
    const userId = useAuthStore.getState().user?.id;
    if (!userId) return;
    set({ isLoading: true });
    const { logs } = await getTodayMoodLogs(userId);
    set({ todayLogs: logs, isLoading: false });
  },

  addLog: async (moodId, note, completedActions) => {
    const userId = useAuthStore.getState().user?.id;
    if (!userId) return { error: new Error("No user logged in") };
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
