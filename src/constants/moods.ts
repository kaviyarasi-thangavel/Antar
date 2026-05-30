import type { PaletteColor } from "@/constants/themes";

export type MoodId = "calm" | "stressed" | "anxious" | "happy" | "angry" | "tired";

export interface MoodDef {
  id: MoodId;
  label: string;
  colorKey: PaletteColor;
  iconName: string;
}

export const MOODS: readonly MoodDef[] = [
  { id: "calm", label: "Calm", colorKey: "moodCalm", iconName: "Leaf" },
  { id: "stressed", label: "Stressed", colorKey: "moodStressed", iconName: "CloudRain" },
  { id: "anxious", label: "Anxious", colorKey: "moodAnxious", iconName: "Wind" },
  { id: "happy", label: "Happy", colorKey: "moodHappy", iconName: "Sun" },
  { id: "angry", label: "Angry", colorKey: "moodAngry", iconName: "Flame" },
  { id: "tired", label: "Tired", colorKey: "moodTired", iconName: "Moon" },
] as const;

export type Mood = typeof MOODS[number];

export function getMoodById(id: MoodId | null): MoodDef | undefined {
  if (!id) return undefined;
  return MOODS.find((m) => m.id === id);
}
