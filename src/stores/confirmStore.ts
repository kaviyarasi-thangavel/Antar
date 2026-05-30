import { create } from "zustand";

export interface ConfirmConfig {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  icon?: string; // Lucide icon name; defaults applied in ConfirmModal
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
}

interface ConfirmState {
  config: ConfirmConfig | null;
  show: (config: ConfirmConfig) => void;
  dismiss: () => void;
}

export const useConfirmStore = create<ConfirmState>((set) => ({
  config: null,
  show: (config) => set({ config }),
  dismiss: () => set({ config: null }),
}));
