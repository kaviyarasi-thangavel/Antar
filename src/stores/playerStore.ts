import { create } from "zustand";
import { Audio } from "expo-av";
import type { AVPlaybackStatus } from "expo-av";

import type { Recommendation } from "@/lib/recommendations/content";

interface PlayerState {
  // Public state
  currentTrack: Recommendation | null;
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  isMiniVisible: boolean;
  isFullscreenOpen: boolean;
  isLoading: boolean;
  lastError: string | null;

  // Internal — Audio.Sound handle. Not for direct consumption by views.
  _sound: Audio.Sound | null;

  // Actions
  play: (rec: Recommendation) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  seekTo: (ms: number) => Promise<void>;
  openFullscreen: () => void;
  closeFullscreen: () => void;
  closeMini: () => Promise<void>;
  clearError: () => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => {
  // Status update handler — fed into every Sound we create.
  const onStatusUpdate = (status: AVPlaybackStatus) => {
    if (!status.isLoaded) {
      // Either still loading or unloaded after error
      if ("error" in status && status.error) {
        console.warn("[player] playback error", status.error);
      }
      return;
    }
    set({
      isPlaying: status.isPlaying,
      positionMs: status.positionMillis ?? 0,
      durationMs: status.durationMillis ?? 0,
    });
    if (status.didJustFinish) {
      // Track completed — keep mini visible at duration, just stop playing.
      set({ isPlaying: false, positionMs: status.durationMillis ?? 0 });
    }
  };

  return {
    currentTrack: null,
    isPlaying: false,
    positionMs: 0,
    durationMs: 0,
    isMiniVisible: false,
    isFullscreenOpen: false,
    isLoading: false,
    lastError: null,
    _sound: null,

    play: async (rec) => {
      console.log("[player] play called", {
        id: rec.id,
        title: rec.title,
        url: rec.audioUrl,
      });
      const { _sound: existing, currentTrack } = get();
      // Same track tapped — just resume if paused.
      if (existing && currentTrack?.id === rec.id) {
        console.log("[player] same track — resuming");
        await existing.playAsync().catch((err) => {
          console.warn("[player] resume failed", err);
        });
        return;
      }
      // Unload any prior sound first.
      if (existing) {
        try {
          await existing.unloadAsync();
        } catch {
          // ignore
        }
      }
      set({
        currentTrack: rec,
        isLoading: true,
        isMiniVisible: true,
        positionMs: 0,
        durationMs: 0,
        isPlaying: false,
        lastError: null,
        _sound: null,
      });
      try {
        console.log("[player] calling Audio.Sound.createAsync");
        const { sound } = await Audio.Sound.createAsync(
          { uri: rec.audioUrl },
          { shouldPlay: true, progressUpdateIntervalMillis: 500 },
          onStatusUpdate,
        );
        console.log("[player] sound created, playing");
        set({ _sound: sound, isLoading: false });
      } catch (error: unknown) {
        console.warn("[player] failed to load track", {
          url: rec.audioUrl,
          error,
          message:
            error instanceof Error ? error.message : String(error ?? ""),
        });
        const raw = error instanceof Error ? error.message : String(error ?? "");
        const lower = raw.toLowerCase();
        const message = raw.includes("404")
          ? "This audio isn't available. Try another track."
          : lower.includes("network") || lower.includes("connection")
            ? "Couldn't connect. Check your internet."
            : "Couldn't play this track. Try another one.";
        const partial = get()._sound;
        if (partial) {
          try {
            await partial.unloadAsync();
          } catch {
            // ignore
          }
        }
        set({
          _sound: null,
          currentTrack: null,
          isPlaying: false,
          isLoading: false,
          positionMs: 0,
          durationMs: 0,
          isMiniVisible: false,
          lastError: message,
        });
      }
    },

    pause: async () => {
      const sound = get()._sound;
      if (!sound) return;
      await sound.pauseAsync().catch(() => {});
    },

    resume: async () => {
      const sound = get()._sound;
      if (!sound) return;
      await sound.playAsync().catch(() => {});
    },

    seekTo: async (ms) => {
      const sound = get()._sound;
      if (!sound) return;
      const clamped = Math.max(0, Math.min(ms, get().durationMs || ms));
      await sound.setPositionAsync(clamped).catch(() => {});
      set({ positionMs: clamped });
    },

    openFullscreen: () => set({ isFullscreenOpen: true }),

    closeFullscreen: () => set({ isFullscreenOpen: false }),

    clearError: () => set({ lastError: null }),

    closeMini: async () => {
      const sound = get()._sound;
      if (sound) {
        try {
          await sound.unloadAsync();
        } catch {
          // ignore
        }
      }
      set({
        _sound: null,
        currentTrack: null,
        isPlaying: false,
        positionMs: 0,
        durationMs: 0,
        isMiniVisible: false,
        isFullscreenOpen: false,
        isLoading: false,
      });
    },
  };
});
