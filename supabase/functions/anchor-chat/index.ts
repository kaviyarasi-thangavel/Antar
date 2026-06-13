// Anchor AI proxy (Supabase Edge Function).
//
// Holds the Groq API key SERVER-SIDE so it never ships in the client bundle.
// Authenticates the caller by their Supabase JWT (rejects 401 otherwise so the
// public URL can't be abused), then forwards the prompt to Groq and returns
// { text } — the exact shape src/lib/anchor/groq.ts parses.
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Public Groq API endpoint + the same model the app used before. Neither is a
// secret; the key is injected separately from env below.
const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "llama-3.3-70b-versatile";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  // CORS preflight (harmless for the RN client; needed if ever called from web).
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  // --- Auth: require a valid Supabase JWT ---------------------------------
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return json({ error: "Unauthorized" }, 401);
  }
  // Validate the token by forwarding it to the auth server via getUser().
  // SUPABASE_URL / SUPABASE_ANON_KEY are auto-injected into the function env.
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? "",
    { global: { headers: { Authorization: authHeader } } },
  );
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return json({ error: "Unauthorized" }, 401);
  }

  // --- Secret -------------------------------------------------------------
  const groqKey = Deno.env.get("GROQ_API_KEY");
  if (!groqKey) {
    console.error("[anchor-chat] GROQ_API_KEY not configured");
    return json({ error: "AI not configured" }, 500);
  }

  // --- Body: must match what groq.ts sends, field-for-field ---------------
  let body: {
    systemPrompt?: string;
    userMessage?: string;
    temperature?: number;
    maxTokens?: number;
  };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }
  const { systemPrompt, userMessage, temperature, maxTokens } = body;
  if (!systemPrompt || !userMessage) {
    return json({ error: "Missing systemPrompt or userMessage" }, 400);
  }

  // --- Call Groq ----------------------------------------------------------
  try {
    const groqRes = await fetch(GROQ_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${groqKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        temperature: temperature ?? 0.85,
        max_tokens: maxTokens ?? 250,
        top_p: 0.95,
      }),
    });

    if (!groqRes.ok) {
      const detail = await groqRes.text().catch(() => "");
      console.warn("[anchor-chat] groq error", groqRes.status, detail);
      // Pass through the statuses the client maps to specific copy (429, 400);
      // collapse the rest to 502 so the client shows its generic "unavailable".
      const status =
        groqRes.status === 429 ? 429 : groqRes.status === 400 ? 400 : 502;
      return json({ error: "Groq request failed" }, status);
    }

    const groqData = await groqRes.json();
    const text: string =
      groqData?.choices?.[0]?.message?.content?.trim() ?? "";
    if (!text) {
      return json({ error: "Empty completion" }, 502);
    }

    // Success shape the client parses: payload.text
    return json({ text });
  } catch (err) {
    console.error("[anchor-chat] groq fetch failed", err);
    return json({ error: "Groq request failed" }, 502);
  }
});
