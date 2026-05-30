import { create } from "zustand";

export type ToastType = "success" | "error" | "warning" | "info" | "welcome";

export interface ToastConfig {
  message: string;
  type: ToastType;
  duration?: number; // ms, default 2800
}

interface ToastState {
  config: ToastConfig | null;
  show: (config: ToastConfig) => void;
  dismiss: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  config: null,
  show: (config) => set({ config: { duration: 2800, ...config } }),
  dismiss: () => set({ config: null }),
}));
