import { create } from "zustand";
import { Audio } from "expo-av";
import type { AVPlaybackStatus } from "expo-av";

import { MEDIA_COPY } from "@/constants/mediaCopy";
import { classifyMediaError, isOfflineNow } from "@/lib/utils/mediaError";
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
  // Stable de-dupe key for the current error (e.g. `audio:{trackId}`), so the
  // toast layer collapses two error paths for one dead track into one toast.
  lastErrorKey: string | null;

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
      // Mid-playback / load failure surfaced via the status callback. Reset the
      // player so the mini doesn't sit stuck on a stale isPlaying, and surface
      // ONE toast through lastError (deduped by key with the play() catch).
      if ("error" in status && status.error) {
        console.warn("[player] playback error", status.error);
        const kind = classifyMediaError(status.error, isOfflineNow());
        const message =
          kind === "network" ? MEDIA_COPY.network : MEDIA_COPY.audioUnavailable;
        const trackId = get().currentTrack?.id;
        const snd = get()._sound;
        if (snd) snd.unloadAsync().catch(() => {});
        set({
          _sound: null,
          currentTrack: null,
          isPlaying: false,
          isLoading: false,
          positionMs: 0,
          durationMs: 0,
          isMiniVisible: false,
          isFullscreenOpen: false,
          lastError: message,
          lastErrorKey: trackId ? `audio:${trackId}` : "audio:unknown",
        });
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
    lastErrorKey: null,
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
        lastErrorKey: null,
        _sound: null,
      });
      // Audio.Sound.createAsync has no AbortSignal, so race it against a 10s
      // timeout. On "connected but dead" networks the load would otherwise hang.
      let didTimeout = false;
      let timeoutId: ReturnType<typeof setTimeout> | undefined;
      try {
        console.log("[player] calling Audio.Sound.createAsync");
        const createPromise = Audio.Sound.createAsync(
          { uri: rec.audioUrl },
          { shouldPlay: true, progressUpdateIntervalMillis: 500 },
          onStatusUpdate,
        );
        // If the timeout wins, the sound may still resolve later — unload it so
        // it can't leak or start playing in the background.
        createPromise
          .then(({ sound }) => {
            if (didTimeout) sound.unloadAsync().catch(() => {});
          })
          .catch(() => {});

        let sound: Audio.Sound;
        try {
          const result = await Promise.race([
            createPromise,
            new Promise<never>((_, reject) => {
              timeoutId = setTimeout(() => {
                didTimeout = true;
                reject(new Error("Audio load timed out"));
              }, 10000);
            }),
          ]);
          sound = result.sound;
        } finally {
          clearTimeout(timeoutId);
        }
        console.log("[player] sound created, playing");
        set({ _sound: sound, isLoading: false });
      } catch (error: unknown) {
        console.warn("[player] failed to load track", {
          url: rec.audioUrl,
          error,
          message:
            error instanceof Error ? error.message : String(error ?? ""),
        });
        // Classify by connectivity (primary signal), not the unreliable
        // createAsync message. Offline → network; online (incl. timeout) →
        // the track itself is unavailable.
        const kind = classifyMediaError(error, isOfflineNow());
        const message =
          kind === "network" ? MEDIA_COPY.network : MEDIA_COPY.audioUnavailable;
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
          isFullscreenOpen: false,
          lastError: message,
          lastErrorKey: `audio:${rec.id}`,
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

    clearError: () => set({ lastError: null, lastErrorKey: null }),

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
