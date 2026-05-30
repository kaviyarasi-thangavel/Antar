import type { MoodId } from "@/constants/moods";

import { supabase } from "./client";

export interface ProfileStats {
  moodCheckIns: number;
  journalEntries: number;
  breathingSessions: number;
  breathingMinutes: number;
  supportContacts: number;
  topMood: MoodId | null;
  topMoodCount: number;
}

const EMPTY_STATS: ProfileStats = {
  moodCheckIns: 0,
  journalEntries: 0,
  breathingSessions: 0,
  breathingMinutes: 0,
  supportContacts: 0,
  topMood: null,
  topMoodCount: 0,
};

export async function getProfileStats(
  userId: string,
): Promise<{ stats: ProfileStats; error: unknown }> {
  try {
    const thirtyDaysAgo = new Date(
      Date.now() - 30 * 24 * 60 * 60 * 1000,
    ).toISOString();

    const [moodRes, journalRes, breathRes, contactsRes, moodDistRes] =
      await Promise.all([
        supabase
          .from("mood_logs")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId),
        supabase
          .from("journal_entries")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId),
        supabase
          .from("breathing_sessions")
          .select("duration_seconds")
          .eq("user_id", userId),
        supabase
          .from("support_contacts")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId),
        supabase
          .from("mood_logs")
          .select("mood_id")
          .eq("user_id", userId)
          .gte("created_at", thirtyDaysAgo),
      ]);

    const moodCheckIns = moodRes.count ?? 0;
    const journalEntries = journalRes.count ?? 0;
    const supportContacts = contactsRes.count ?? 0;

    const breathRows =
      (breathRes.data as { duration_seconds: number | null }[] | null) ?? [];
    const breathingSessions = breathRows.length;
    const breathingSeconds = breathRows.reduce(
      (sum, row) => sum + (row.duration_seconds || 0),
      0,
    );
    const breathingMinutes = Math.round(breathingSeconds / 60);

    let topMood: MoodId | null = null;
    let topMoodCount = 0;
    const moodDistRows =
      (moodDistRes.data as { mood_id: MoodId }[] | null) ?? [];
    if (moodDistRows.length > 0) {
      const counts: Record<string, number> = {};
      for (const row of moodDistRows) {
        counts[row.mood_id] = (counts[row.mood_id] || 0) + 1;
      }
      for (const [mood, count] of Object.entries(counts)) {
        if (count > topMoodCount) {
          topMoodCount = count;
          topMood = mood as MoodId;
        }
      }
    }

    return {
      stats: {
        moodCheckIns,
        journalEntries,
        breathingSessions,
        breathingMinutes,
        supportContacts,
        topMood,
        topMoodCount,
      },
      error: null,
    };
  } catch (error) {
    return { stats: EMPTY_STATS, error };
  }
}

export type AnalyticsPeriod = "day" | "week" | "month";

export interface MoodDistribution {
  moodId: MoodId;
  count: number;
}

export interface MoodAnalytics {
  distribution: MoodDistribution[];
  totalCheckIns: number;
  topMood: MoodId | null;
}

export async function getMoodAnalytics(
  userId: string,
  period: AnalyticsPeriod,
): Promise<{ analytics: MoodAnalytics; error: unknown }> {
  const empty: MoodAnalytics = {
    distribution: [],
    totalCheckIns: 0,
    topMood: null,
  };

  const now = new Date();
  const start = new Date();
  if (period === "day") {
    start.setHours(0, 0, 0, 0);
  } else if (period === "week") {
    start.setDate(now.getDate() - 7);
  } else {
    start.setDate(now.getDate() - 30);
  }

  try {
    const { data, error } = await supabase
      .from("mood_logs")
      .select("mood_id")
      .eq("user_id", userId)
      .gte("created_at", start.toISOString());

    if (error) return { analytics: empty, error };

    const counts: Record<string, number> = {};
    for (const row of ((data ?? []) as { mood_id: MoodId }[])) {
      counts[row.mood_id] = (counts[row.mood_id] || 0) + 1;
    }

    const distribution: MoodDistribution[] = Object.entries(counts)
      .map(([moodId, count]) => ({ moodId: moodId as MoodId, count }))
      .sort((a, b) => b.count - a.count);

    const totalCheckIns = distribution.reduce((sum, d) => sum + d.count, 0);
    const topMood = distribution.length > 0 ? distribution[0].moodId : null;

    return {
      analytics: { distribution, totalCheckIns, topMood },
      error: null,
    };
  } catch (error) {
    return { analytics: empty, error };
  }
}
