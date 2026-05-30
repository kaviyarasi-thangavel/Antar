import { create } from "zustand";

import type { Recommendation } from "@/lib/recommendations/content";

interface VideoState {
  currentVideo: Recommendation | null;
  openVideo: (rec: Recommendation) => void;
  closeVideo: () => void;
}

export const useVideoStore = create<VideoState>((set) => ({
  currentVideo: null,
  openVideo: (rec) => set({ currentVideo: rec }),
  closeVideo: () => set({ currentVideo: null }),
}));
