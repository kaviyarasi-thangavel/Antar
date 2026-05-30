export interface Reflection {
  id: string;       // stable identifier like "r001", "r002"
  quote: string;    // the standout line shown in italic
  body: string;     // the 1-2 sentence elaboration shown below
}

// REFLECTIONS — written in Antar's voice
// Voice rules:
// - Short, warm, plain language
// - No jargon (no "calibrate", "somatic", "neural", etc.)
// - Open-ended, not prescriptive
// - Present-tense observations, not commands
// - Italic-worthy (like something from a journal)
//
// Currently 10 reflections to start. Add more over time — target ~60 for full year coverage.
// To add: append new objects with sequential IDs (r011, r012, etc.). Order doesn't matter.

export const REFLECTIONS: Reflection[] = [
  {
    id: "r001",
    quote: "Growth happens in the warm, silent pauses between your busy thoughts.",
    body: "Notice them today. The pause between two breaths is also breath.",
  },
  {
    id: "r002",
    quote: "Be patient with yourself. You're becoming.",
    body: "Whatever you're working through today doesn't need to be solved by tonight.",
  },
  {
    id: "r003",
    quote: "Today, your only job is to notice.",
    body: "Not to fix, not to change. Just notice what's here.",
  },
  {
    id: "r004",
    quote: "Rest is not the opposite of progress. It is progress.",
    body: "The body that learns to rest is the body that learns to move forward.",
  },
  {
    id: "r005",
    quote: "The breath you just took is already in the past. Notice the next one.",
    body: "This moment is the only one that's ever yours.",
  },
  {
    id: "r006",
    quote: "You don't have to fix it. Just be with it.",
    body: "Some feelings ask to be felt, not solved. Sit with this one for a moment.",
  },
  {
    id: "r007",
    quote: "You are allowed to take up space today.",
    body: "Your presence is not an apology. It's an offering.",
  },
  {
    id: "r008",
    quote: "What if today, kindness to yourself was the radical act?",
    body: "Soften toward the version of you that's reading this right now.",
  },
  {
    id: "r009",
    quote: "Some days are for becoming, some are for being.",
    body: "Today might be a being day. That's enough.",
  },
  {
    id: "r010",
    quote: "Notice what's already gentle in your life.",
    body: "The lamp light. The warmth of tea. The fact that you're here.",
  },
];

// Day-of-year selector — picks one reflection per day, deterministically
function getDayOfYear(date: Date = new Date()): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  return Math.floor(diff / oneDay);
}

export function getTodayReflection(): Reflection {
  const dayOfYear = getDayOfYear();
  const index = dayOfYear % REFLECTIONS.length;
  return REFLECTIONS[index];
}

// To preview a specific day during dev:
// import { REFLECTIONS } from "@/lib/utils/reflection";
// console.log(REFLECTIONS[5]); // shows the 6th reflection
//
// To force a specific reflection for testing:
// Temporarily modify getTodayReflection() to: return REFLECTIONS[5]; (or any index)
