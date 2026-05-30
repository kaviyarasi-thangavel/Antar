import { Appearance } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";

import type { ResolvedTheme, ThemeMode } from "@/constants/themes";

const STORAGE_KEY = "antar_theme_mode";

function resolve(mode: ThemeMode): ResolvedTheme {
  if (mode !== "system") return mode;
  return Appearance.getColorScheme() === "light" ? "light" : "dark";
}

interface ThemeState {
  mode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setMode: (mode: ThemeMode) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  mode: "system",
  resolvedTheme: resolve("system"),
  setMode: (mode) => {
    AsyncStorage.setItem(STORAGE_KEY, mode).catch(() => {});
    set({ mode, resolvedTheme: resolve(mode) });
  },
}));

// Hydrate from storage at module load. The splash gives ~4 s for this to complete
// before any themed screen renders, so practical flicker is zero.
AsyncStorage.getItem(STORAGE_KEY)
  .then((stored) => {
    if (stored === "dark" || stored === "light" || stored === "system") {
      useThemeStore.setState({ mode: stored, resolvedTheme: resolve(stored) });
    }
  })
  .catch(() => {});

// Subscribe to OS color-scheme changes once. When the user is on "system" mode and
// flips their phone setting, the app follows live.
Appearance.addChangeListener(({ colorScheme }) => {
  const { mode } = useThemeStore.getState();
  if (mode !== "system") return;
  useThemeStore.setState({
    resolvedTheme: colorScheme === "light" ? "light" : "dark",
  });
});
