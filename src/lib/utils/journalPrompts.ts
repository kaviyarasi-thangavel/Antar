// 10 starter prompts in Antar's voice. Add more over time.
// Voice: short, warm, open-ended. No "should" or "must". Invites attention.

export interface JournalPrompt {
  id: string;
  question: string;
}

export const PROMPTS: JournalPrompt[] = [
  { id: "p001", question: "What is one gentle detail that made you smile today?" },
  { id: "p002", question: "What feeling is asking for your attention right now?" },
  { id: "p003", question: "What did you let go of this week, even quietly?" },
  { id: "p004", question: "Who or what made you feel safe lately?" },
  { id: "p005", question: "What's something you'd tell yourself from a year ago?" },
  { id: "p006", question: "What would it mean to be kind to yourself today?" },
  { id: "p007", question: "What did your body need today that it might not have gotten?" },
  { id: "p008", question: "When did you last feel truly rested?" },
  { id: "p009", question: "What's one thing you're carrying that isn't yours to hold?" },
  { id: "p010", question: "What would it look like to forgive yourself for something small?" },
];

export function getRandomPrompt(excludeId?: string): JournalPrompt {
  const pool = excludeId ? PROMPTS.filter((p) => p.id !== excludeId) : PROMPTS;
  return pool[Math.floor(Math.random() * pool.length)];
}
