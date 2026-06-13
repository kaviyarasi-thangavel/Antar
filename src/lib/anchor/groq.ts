import { MEDIA_COPY } from "@/constants/mediaCopy";
import { supabase } from "@/lib/supabase/client";

// Anchor AI is proxied through a Supabase Edge Function so the Groq API key
// stays server-side and never ships in the client bundle. The URL is derived
// from the existing Supabase project URL — nothing extra to manage. If the
// function ever lives on a different project, override ANCHOR_FN_URL.
const ANCHOR_FN_URL = `${process.env.EXPO_PUBLIC_SUPABASE_URL ?? ""}/functions/v1/anchor-chat`;

export interface AIOptions {
  temperature?: number;
  maxTokens?: number;
}

export async function generateText(
  systemPrompt: string,
  userMessage: string,
  options: AIOptions = {},
): Promise<{ text: string | null; error: string | null }> {
  // The Edge Function authenticates the caller by their Supabase JWT. Without a
  // session there's nothing to send, so fail gracefully rather than call unauthed.
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) {
    return { text: null, error: MEDIA_COPY.network };
  }

  // Fail fast on "connected but dead" networks (captive portals, dead zones)
  // where NetInfo reports connected but the request would otherwise hang.
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(ANCHOR_FN_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        systemPrompt,
        userMessage,
        temperature: options.temperature ?? 0.85,
        maxTokens: options.maxTokens ?? 250,
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      console.warn("[anchor] function error", response.status, errText);
      if (response.status === 429) {
        return {
          text: null,
          error: "Too many requests. Wait a moment and try again.",
        };
      }
      if (response.status === 401 || response.status === 403) {
        // Auth/session problem now (the key lives server-side), not a bad key.
        return { text: null, error: "AI is unavailable right now." };
      }
      if (response.status === 400) {
        return {
          text: null,
          error: "Couldn't generate. Try a different prompt.",
        };
      }
      return { text: null, error: "AI is unavailable right now." };
    }

    const payload = await response.json();
    // Accept either a thin proxy's { text } or an OpenAI-style choices array.
    const raw =
      payload?.text ?? payload?.choices?.[0]?.message?.content ?? "";
    const text = typeof raw === "string" ? raw.trim() : "";

    if (!text) {
      return {
        text: null,
        error: "Couldn't generate. Try a different prompt.",
      };
    }

    // Strip common AI artifacts
    const cleaned = text
      .replace(
        /^(here'?s? a journal entry:?|here'?s? a starter:?|here'?s? the rephrased.*?:?|sure[,!]?|as an ai.*?[\.\n])/i,
        "",
      )
      .replace(/^["']|["']$/g, "")
      .trim();

    return { text: cleaned, error: null };
  } catch (error) {
    // AbortError (the 15s timeout) lands here too — same friendly message.
    console.warn("[anchor] fetch failed", error);
    return { text: null, error: MEDIA_COPY.network };
  } finally {
    clearTimeout(timeoutId);
  }
}
