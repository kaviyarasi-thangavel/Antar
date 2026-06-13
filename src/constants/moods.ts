import type { PaletteColor } from "@/constants/themes";

export type MoodId = "calm" | "stressed" | "anxious" | "happy" | "angry" | "tired";

/**
 * How long a check-in stays the "current" mood on Home. Single source of truth,
 * shared by BOTH the Home highlight/auto-reset AND the journal mood hand-off so
 * the two windows can never drift apart.
 */
export const MOOD_FRESHNESS_MS = 3 * 60 * 60 * 1000; // 3 hours

export interface MoodDef {
  id: MoodId;
  label: string;
  colorKey: PaletteColor;
  iconName: string;
  // Drives the selection celebration: "positive" → a brief celebratory burst;
  // "soft" → a slow, gentle particle drift (never a celebratory pop on a hard
  // mood — throwing confetti at "angry" reads wrong in a wellness app).
  valence: "positive" | "soft";
}

export const MOODS: readonly MoodDef[] = [
  { id: "calm", label: "Calm", colorKey: "moodCalm", iconName: "Leaf", valence: "positive" },
  { id: "stressed", label: "Stressed", colorKey: "moodStressed", iconName: "CloudRain", valence: "soft" },
  { id: "anxious", label: "Anxious", colorKey: "moodAnxious", iconName: "Wind", valence: "soft" },
  { id: "happy", label: "Happy", colorKey: "moodHappy", iconName: "Sun", valence: "positive" },
  { id: "angry", label: "Angry", colorKey: "moodAngry", iconName: "Flame", valence: "soft" },
  { id: "tired", label: "Tired", colorKey: "moodTired", iconName: "Moon", valence: "soft" },
] as const;

export type Mood = typeof MOODS[number];

export function getMoodById(id: MoodId | null): MoodDef | undefined {
  if (!id) return undefined;
  return MOODS.find((m) => m.id === id);
}
