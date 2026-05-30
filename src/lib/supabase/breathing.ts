import { supabase } from "./client";

export interface BreathingSession {
  id: string;
  user_id: string;
  technique_id: string;
  duration_seconds: number;
  completed: boolean;
  created_at: string;
}

export async function saveBreathingSession(
  userId: string,
  techniqueId: string,
  durationSeconds: number,
  completed: boolean,
): Promise<{ session: BreathingSession | null; error: unknown }> {
  const { data, error } = await supabase
    .from("breathing_sessions")
    .insert({
      user_id: userId,
      technique_id: techniqueId,
      duration_seconds: durationSeconds,
      completed,
    })
    .select()
    .single();
  return { session: (data as BreathingSession | null) ?? null, error };
}

export async function getTodayBreathingSessions(
  userId: string,
): Promise<{ sessions: BreathingSession[]; error: unknown }> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const { data, error } = await supabase
    .from("breathing_sessions")
    .select("*")
    .eq("user_id", userId)
    .gte("created_at", startOfDay.toISOString())
    .order("created_at", { ascending: false });

  return { sessions: (data as BreathingSession[] | null) ?? [], error };
}
