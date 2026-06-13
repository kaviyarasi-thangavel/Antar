import type { MoodId } from "@/constants/moods";

import { supabase } from "./client";

export interface JournalEntry {
  id: string;
  user_id: string;
  content: string;
  mood_id: MoodId | null;
  emotion_tags: string[];
  voice_memo_url: string | null;
  image_url: string | null;
  created_at: string;
  updated_at: string;
  /**
   * Client-only flag. Set on optimistic entries that were saved offline and are
   * still waiting in the local sync queue. Supabase never returns this.
   */
  pending?: boolean;
}

export async function getEntries(
  userId: string,
  limit = 50,
): Promise<{ entries: JournalEntry[]; error: unknown }> {
  const { data, error } = await supabase
    .from("journal_entries")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return { entries: (data ?? []) as JournalEntry[], error };
}

export async function createEntry(
  userId: string,
  entry: {
    content: string;
    mood_id?: MoodId | null;
    image_url?: string | null;
    voice_memo_url?: string | null;
    created_at?: string;
  },
): Promise<{ entry: JournalEntry | null; error: unknown }> {
  const { data, error } = await supabase
    .from("journal_entries")
    .insert({
      user_id: userId,
      content: entry.content,
      mood_id: entry.mood_id || null,
      image_url: entry.image_url || null,
      voice_memo_url: entry.voice_memo_url || null,
      emotion_tags: [],
      // Offline entries pass their original capture time so a reflection written
      // offline and synced later keeps its authored date. Online writes omit
      // this and let the column default (now()) apply.
      ...(entry.created_at ? { created_at: entry.created_at } : {}),
    })
    .select()
    .single();
  return { entry: (data as JournalEntry | null) ?? null, error };
}

export async function deleteEntry(
  entryId: string,
): Promise<{ error: unknown }> {
  const { error } = await supabase
    .from("journal_entries")
    .delete()
    .eq("id", entryId);
  return { error };
}

export async function uploadJournalImage(
  userId: string,
  uri: string,
): Promise<{ url: string | null; error: unknown }> {
  try {
    const response = await fetch(uri);
    const blob = await response.blob();
    const fileExt = uri.split(".").pop()?.toLowerCase() || "jpg";
    const mimeExt = fileExt === "jpg" ? "jpeg" : fileExt;
    const filePath = `${userId}/${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("journal-images")
      .upload(filePath, blob, {
        contentType: `image/${mimeExt}`,
        upsert: false,
      });

    if (uploadError) return { url: null, error: uploadError };

    // Private bucket — generate a signed URL valid for 1 year.
    const { data, error: signError } = await supabase.storage
      .from("journal-images")
      .createSignedUrl(filePath, 60 * 60 * 24 * 365);

    if (signError) return { url: null, error: signError };
    return { url: data.signedUrl, error: null };
  } catch (error) {
    return { url: null, error };
  }
}

export async function uploadVoiceMemo(
  userId: string,
  uri: string,
): Promise<{ url: string | null; error: unknown }> {
  try {
    const response = await fetch(uri);
    const blob = await response.blob();
    const filePath = `${userId}/${Date.now()}.m4a`;

    const { error: uploadError } = await supabase.storage
      .from("voice-memos")
      .upload(filePath, blob, {
        contentType: "audio/m4a",
        upsert: false,
      });

    if (uploadError) return { url: null, error: uploadError };

    const { data, error: signError } = await supabase.storage
      .from("voice-memos")
      .createSignedUrl(filePath, 60 * 60 * 24 * 365);

    if (signError) return { url: null, error: signError };
    return { url: data.signedUrl, error: null };
  } catch (error) {
    return { url: null, error };
  }
}
