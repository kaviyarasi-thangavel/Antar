import type { MoodId } from "@/constants/moods";

export interface CopingAction {
  id: string;
  label: string;
}

// Mood-specific gentle suggestions. Loose, optional — no pressure.
export const COPING_ACTIONS: Record<MoodId, CopingAction[]> = {
  calm: [
    { id: "calm-1", label: "Notice three things you're grateful for" },
    { id: "calm-2", label: "Take a slow breath and savor this ease" },
    { id: "calm-3", label: "Write down what's helping you feel steady" },
  ],
  stressed: [
    { id: "stressed-1", label: "Try a few slow breaths" },
    { id: "stressed-2", label: "Name the one thing pressing on you most" },
    { id: "stressed-3", label: "Step away for two minutes" },
    { id: "stressed-4", label: "Unclench your jaw and drop your shoulders" },
  ],
  anxious: [
    { id: "anxious-1", label: "Name five things you can see right now" },
    { id: "anxious-2", label: "Try one long, slow exhale" },
    { id: "anxious-3", label: "Put a hand on your chest and just breathe" },
    { id: "anxious-4", label: "Remind yourself: this feeling will pass" },
  ],
  happy: [
    { id: "happy-1", label: "Pause and really feel this moment" },
    { id: "happy-2", label: "Note what brought this on" },
    { id: "happy-3", label: "Share it with someone you trust" },
  ],
  angry: [
    { id: "angry-1", label: "Take a few deep breaths before reacting" },
    { id: "angry-2", label: "Name what's underneath the anger" },
    { id: "angry-3", label: "Step outside or move your body" },
    { id: "angry-4", label: "Let yourself feel it without acting on it" },
  ],
  tired: [
    { id: "tired-1", label: "Let yourself rest without guilt" },
    { id: "tired-2", label: "Drink a glass of water" },
    { id: "tired-3", label: "Step away from screens for a moment" },
    { id: "tired-4", label: "Be gentle with what you expect of yourself" },
  ],
};

export function getCopingActions(moodId: MoodId): CopingAction[] {
  return COPING_ACTIONS[moodId] || [];
}
