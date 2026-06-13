import { create } from "zustand";

export type ToastType =
  | "success"
  | "error"
  | "warning"
  | "info"
  | "welcome"
  | "calm";

export interface ToastConfig {
  message: string;
  type: ToastType;
  duration?: number; // ms, default 2800
  /**
   * Optional de-dupe key. If a toast with the same key was shown within the
   * cooldown window, the repeat is ignored (the timer is NOT reset). Lets a
   * single media failure that trips two error paths yield exactly one toast.
   * Un-keyed toasts keep the original single-slot replace behavior.
   */
  dedupeKey?: string;
}

interface ToastState {
  config: ToastConfig | null;
  show: (config: ToastConfig) => void;
  dismiss: () => void;
}

const DEDUPE_MS = 3000;
const recentKeys = new Map<string, number>();

export const useToastStore = create<ToastState>((set) => ({
  config: null,
  show: (config) => {
    if (config.dedupeKey) {
      const now = Date.now();
      const last = recentKeys.get(config.dedupeKey);
      if (last !== undefined && now - last < DEDUPE_MS) return;
      recentKeys.set(config.dedupeKey, now);
      // Prune stale keys so the map can't grow unbounded.
      for (const [k, t] of recentKeys) {
        if (now - t >= DEDUPE_MS) recentKeys.delete(k);
      }
    }
    set({ config: { duration: 2800, ...config } });
  },
  dismiss: () => set({ config: null }),
}));
