import type { MoodId } from "@/constants/moods";

import { supabase } from "./client";

export interface MoodLog {
  id: string;
  user_id: string;
  mood_id: MoodId;
  note: string | null;
  photo_url: string | null;
  completed_actions: string[];
  created_at: string;
}

export async function logMood(
  userId: string,
  moodId: MoodId,
  note?: string | null,
  completedActions?: string[],
): Promise<{ log: MoodLog | null; error: unknown }> {
  const { data, error } = await supabase
    .from("mood_logs")
    .insert({
      user_id: userId,
      mood_id: moodId,
      note: note || null,
      completed_actions: completedActions || [],
    })
    .select()
    .single();
  return { log: (data as MoodLog | null) ?? null, error };
}

export async function getTodayMoodLogs(
  userId: string,
): Promise<{ logs: MoodLog[]; error: unknown }> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const { data, error } = await supabase
    .from("mood_logs")
    .select("*")
    .eq("user_id", userId)
    .gte("created_at", startOfDay.toISOString())
    .order("created_at", { ascending: false });

  return { logs: (data as MoodLog[] | null) ?? [], error };
}

export async function deleteMoodLog(
  logId: string,
): Promise<{ error: unknown }> {
  const { error } = await supabase.from("mood_logs").delete().eq("id", logId);
  return { error };
}
