const API_KEY = process.env.EXPO_PUBLIC_GROQ_API_KEY;
const MODEL = "llama-3.3-70b-versatile";
const ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";

export interface AIOptions {
  temperature?: number;
  maxTokens?: number;
}

export async function generateText(
  systemPrompt: string,
  userMessage: string,
  options: AIOptions = {},
): Promise<{ text: string | null; error: string | null }> {
  if (!API_KEY) {
    return { text: null, error: "AI is unavailable right now." };
  }

  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        temperature: options.temperature ?? 0.85,
        max_tokens: options.maxTokens ?? 250,
        top_p: 0.95,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.warn("[groq] API error", response.status, errText);
      if (response.status === 429) {
        return {
          text: null,
          error: "Too many requests. Wait a moment and try again.",
        };
      }
      if (response.status === 401) {
        return {
          text: null,
          error: "AI key is invalid. Check your configuration.",
        };
      }
      if (response.status === 400) {
        return {
          text: null,
          error: "Couldn't generate. Try a different prompt.",
        };
      }
      return { text: null, error: "AI is unavailable right now." };
    }

    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content?.trim();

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
    console.warn("[groq] fetch failed", error);
    return { text: null, error: "Couldn't connect. Check your internet." };
  }
}
