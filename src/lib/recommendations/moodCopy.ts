import type { MoodId } from "@/constants/moods";

export interface MoodCopy {
  headline: string;
  subheading: string;
  suggestedTitle: string;
  suggestedDescription: string;
  suggestedAction: string;
}

export const MOOD_COPY: Record<MoodId, MoodCopy> = {
  calm: {
    headline: "Stay in this calm.",
    subheading: "Capture what's helping, or just sit with it.",
    suggestedTitle: "Gratitude note",
    suggestedDescription: "Write one thing you're noticing right now.",
    suggestedAction: "journal/new",
  },
  stressed: {
    headline: "Let's ease the pressure.",
    subheading: "Pick something that fits, or just sit with it.",
    suggestedTitle: "Box breathing",
    suggestedDescription: "Four counts in, four counts out. Four minutes total.",
    suggestedAction: "breathing/box",
  },
  anxious: {
    headline: "Let's slow this down.",
    subheading: "Pick something that fits, or just sit with it.",
    suggestedTitle: "Physiological sigh",
    suggestedDescription:
      "Two quick inhales, one long exhale. Resets your nervous system.",
    suggestedAction: "breathing/physiological-sigh",
  },
  happy: {
    headline: "Hold onto this feeling.",
    subheading: "Capture this lightness, or just enjoy it.",
    suggestedTitle: "Quick journal entry",
    suggestedDescription: "Note what made today different.",
    suggestedAction: "journal/new",
  },
  angry: {
    headline: "Let's release some pressure.",
    subheading: "Pick something that fits, or just sit with it.",
    suggestedTitle: "Physiological sigh",
    suggestedDescription: "Two quick inhales, one long exhale.",
    suggestedAction: "breathing/physiological-sigh",
  },
  tired: {
    headline: "Let's reset gently.",
    subheading: "Pick something that fits, or just sit with it.",
    suggestedTitle: "Sleep wind-down",
    suggestedDescription: "Rest. Your cognitive load was high today.",
    suggestedAction: "breathing/4-7-8",
  },
};
