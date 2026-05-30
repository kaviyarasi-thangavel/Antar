import type { MoodId } from "@/constants/moods";

const VALID_MOODS: MoodId[] = [
  "calm",
  "stressed",
  "anxious",
  "happy",
  "angry",
  "tired",
];

export interface ParsedMessage {
  text: string; // message with tag stripped
  suggestedMood: MoodId | null;
}

export function parseSuggestion(content: string): ParsedMessage {
  const match = content.match(/\[suggest:(\w+)\]/i);
  if (!match) {
    return { text: content.trim(), suggestedMood: null };
  }

  const mood = match[1].toLowerCase() as MoodId;
  const text = content.replace(/\[suggest:\w+\]/i, "").trim();

  if (VALID_MOODS.includes(mood)) {
    return { text, suggestedMood: mood };
  }
  return { text, suggestedMood: null };
}
