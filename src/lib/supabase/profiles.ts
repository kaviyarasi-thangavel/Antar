import { supabase } from "./client";

export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  stress_level: "rarely" | "sometimes" | "often" | "most-days" | null;
  goals: string[];
  onboarded_at: string | null;
  is_anonymous: boolean;
  created_at: string;
  updated_at: string;
}

export async function getProfile(
  userId: string,
): Promise<{ profile: Profile | null; error: unknown }> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();
  return { profile: (data as Profile | null) ?? null, error };
}

export async function updateProfile(
  userId: string,
  updates: Partial<Profile>,
): Promise<{ error: unknown }> {
  const { error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", userId);
  return { error };
}

export async function uploadAvatar(
  userId: string,
  uri: string,
): Promise<{ url: string | null; error: unknown }> {
  try {
    const fileExt = (
      uri.split(".").pop()?.split("?")[0] || "jpg"
    ).toLowerCase();
    const filePath = `${userId}/avatar-${Date.now()}.${fileExt}`;
    const contentType = `image/${fileExt === "jpg" ? "jpeg" : fileExt}`;

    // React Native FormData upload — avoids the Android blob() empty-body issue.
    const formData = new FormData();
    formData.append("file", {
      uri,
      name: `avatar-${Date.now()}.${fileExt}`,
      type: contentType,
    } as unknown as Blob);

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(filePath, formData, {
        contentType,
        upsert: true,
      });

    if (uploadError) {
      console.warn(
        "[upload-avatar] upload error",
        uploadError.message,
        uploadError,
      );
      return { url: null, error: uploadError };
    }

    const { data } = supabase.storage.from("avatars").getPublicUrl(filePath);
    return { url: data.publicUrl, error: null };
  } catch (error) {
    console.warn("[upload-avatar] catch", error);
    return { url: null, error };
  }
}

export async function completeOnboarding(
  userId: string,
  stressLevel: Profile["stress_level"],
  goals: string[],
): Promise<{ error: unknown }> {
  return updateProfile(userId, {
    stress_level: stressLevel,
    goals,
    onboarded_at: new Date().toISOString(),
  });
}
