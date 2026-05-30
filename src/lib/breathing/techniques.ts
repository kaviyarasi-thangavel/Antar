export type LevelId = "beginner" | "intermediate" | "advanced";

export interface BreathingPhase {
  label: string;
  durationMs: number;
  targetScale: number;
}

export interface BreathingLevel {
  id: LevelId;
  label: string;
  description: string;
  phases: BreathingPhase[];
  patternLabel: string; // e.g., "4-4-4-4"
}

export interface BreathingTechnique {
  id: "box" | "478" | "physiological-sigh";
  name: string;
  shortDescription: string;
  longDescription: string;
  levels: Record<LevelId, BreathingLevel>;
  defaultLevel: LevelId;
}

const INHALE_SCALE = 1.25;
const EXHALE_SCALE = 0.75;
const HOLD_SCALE_HIGH = 1.25;
const HOLD_SCALE_LOW = 0.75;

export const TECHNIQUES: BreathingTechnique[] = [
  {
    id: "box",
    name: "Box Breathing",
    shortDescription:
      "Elite responders use this to lower fight-or-flight response.",
    longDescription:
      "Equal counts in all four directions. Steady the nervous system.",
    defaultLevel: "beginner",
    levels: {
      beginner: {
        id: "beginner",
        label: "Beginner",
        description: "Gentle entry. Equal short breaths.",
        patternLabel: "4-4-4-4",
        phases: [
          { label: "Inhale", durationMs: 4000, targetScale: INHALE_SCALE },
          { label: "Hold", durationMs: 4000, targetScale: HOLD_SCALE_HIGH },
          { label: "Exhale", durationMs: 4000, targetScale: EXHALE_SCALE },
          { label: "Hold", durationMs: 4000, targetScale: HOLD_SCALE_LOW },
        ],
      },
      intermediate: {
        id: "intermediate",
        label: "Intermediate",
        description: "Deeper rhythm. Builds lung capacity.",
        patternLabel: "5-5-5-5",
        phases: [
          { label: "Inhale", durationMs: 5000, targetScale: INHALE_SCALE },
          { label: "Hold", durationMs: 5000, targetScale: HOLD_SCALE_HIGH },
          { label: "Exhale", durationMs: 5000, targetScale: EXHALE_SCALE },
          { label: "Hold", durationMs: 5000, targetScale: HOLD_SCALE_LOW },
        ],
      },
      advanced: {
        id: "advanced",
        label: "Advanced",
        description: "Strong rhythm. Practiced breathers only.",
        patternLabel: "6-6-6-6",
        phases: [
          { label: "Inhale", durationMs: 6000, targetScale: INHALE_SCALE },
          { label: "Hold", durationMs: 6000, targetScale: HOLD_SCALE_HIGH },
          { label: "Exhale", durationMs: 6000, targetScale: EXHALE_SCALE },
          { label: "Hold", durationMs: 6000, targetScale: HOLD_SCALE_LOW },
        ],
      },
    },
  },
  {
    id: "478",
    name: "4-7-8 Relaxation",
    shortDescription: "A natural tranquilizer for the nervous system.",
    longDescription:
      "Inhale 4, hold 7, exhale 8. Activates rest response.",
    defaultLevel: "beginner",
    levels: {
      beginner: {
        id: "beginner",
        label: "Beginner",
        description: "Standard pattern. Most studied.",
        patternLabel: "4-7-8",
        phases: [
          { label: "Inhale", durationMs: 4000, targetScale: INHALE_SCALE },
          { label: "Hold", durationMs: 7000, targetScale: HOLD_SCALE_HIGH },
          { label: "Exhale", durationMs: 8000, targetScale: EXHALE_SCALE },
        ],
      },
      intermediate: {
        id: "intermediate",
        label: "Intermediate",
        description: "Slower rhythm. Deeper release.",
        patternLabel: "5-8-10",
        phases: [
          { label: "Inhale", durationMs: 5000, targetScale: INHALE_SCALE },
          { label: "Hold", durationMs: 8000, targetScale: HOLD_SCALE_HIGH },
          { label: "Exhale", durationMs: 10000, targetScale: EXHALE_SCALE },
        ],
      },
      advanced: {
        id: "advanced",
        label: "Advanced",
        description: "Long exhale. Maximum vagal activation.",
        patternLabel: "6-10-12",
        phases: [
          { label: "Inhale", durationMs: 6000, targetScale: INHALE_SCALE },
          { label: "Hold", durationMs: 10000, targetScale: HOLD_SCALE_HIGH },
          { label: "Exhale", durationMs: 12000, targetScale: EXHALE_SCALE },
        ],
      },
    },
  },
  {
    id: "physiological-sigh",
    name: "Physiological Sigh",
    shortDescription:
      "Double quick inhalation followed by a long exhale.",
    longDescription:
      "Two inhales, one long exhale. Resets the nervous system quickly.",
    defaultLevel: "beginner",
    levels: {
      beginner: {
        id: "beginner",
        label: "Beginner",
        description: "Standard sigh pattern.",
        patternLabel: "4-1-6",
        phases: [
          { label: "Inhale", durationMs: 4000, targetScale: INHALE_SCALE },
          { label: "Top up", durationMs: 1000, targetScale: INHALE_SCALE + 0.05 },
          { label: "Exhale", durationMs: 6000, targetScale: EXHALE_SCALE },
        ],
      },
      intermediate: {
        id: "intermediate",
        label: "Intermediate",
        description: "Deeper second inhale.",
        patternLabel: "4-2-8",
        phases: [
          { label: "Inhale", durationMs: 4000, targetScale: INHALE_SCALE },
          { label: "Top up", durationMs: 2000, targetScale: INHALE_SCALE + 0.05 },
          { label: "Exhale", durationMs: 8000, targetScale: EXHALE_SCALE },
        ],
      },
      advanced: {
        id: "advanced",
        label: "Advanced",
        description: "Longest exhale, deepest reset.",
        patternLabel: "5-2-10",
        phases: [
          { label: "Inhale", durationMs: 5000, targetScale: INHALE_SCALE },
          { label: "Top up", durationMs: 2000, targetScale: INHALE_SCALE + 0.05 },
          { label: "Exhale", durationMs: 10000, targetScale: EXHALE_SCALE },
        ],
      },
    },
  },
];

export function getTechniqueById(id: string): BreathingTechnique | null {
  return TECHNIQUES.find((t) => t.id === id) || null;
}
