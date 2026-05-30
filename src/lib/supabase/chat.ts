import { supabase } from "./client";

export interface ChatMessage {
  id: string;
  session_id: string;
  user_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

// Get or create the user's ongoing session.
export async function getOrCreateSession(
  userId: string,
): Promise<{ sessionId: string | null; error: unknown }> {
  const { data: existing, error: findError } = await supabase
    .from("chat_sessions")
    .select("id")
    .eq("user_id", userId)
    .order("last_message_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (findError) return { sessionId: null, error: findError };
  if (existing) return { sessionId: existing.id as string, error: null };

  const { data: created, error: createError } = await supabase
    .from("chat_sessions")
    .insert({ user_id: userId })
    .select("id")
    .single();

  if (createError) return { sessionId: null, error: createError };
  return { sessionId: created.id as string, error: null };
}

export async function getMessages(
  sessionId: string,
): Promise<{ messages: ChatMessage[]; error: unknown }> {
  const { data, error } = await supabase
    .from("chat_messages")
    .select("*")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true });
  return { messages: (data ?? []) as ChatMessage[], error };
}

export async function clearMessages(
  sessionId: string,
): Promise<{ error: unknown }> {
  const { error } = await supabase
    .from("chat_messages")
    .delete()
    .eq("session_id", sessionId);
  return { error };
}

export async function saveMessage(
  sessionId: string,
  userId: string,
  role: "user" | "assistant",
  content: string,
): Promise<{ message: ChatMessage | null; error: unknown }> {
  const { data, error } = await supabase
    .from("chat_messages")
    .insert({ session_id: sessionId, user_id: userId, role, content })
    .select()
    .single();

  // Touch session's last_message_at so getOrCreateSession picks this one next.
  if (!error) {
    await supabase
      .from("chat_sessions")
      .update({ last_message_at: new Date().toISOString() })
      .eq("id", sessionId);
  }

  return { message: (data as ChatMessage | null) ?? null, error };
}
