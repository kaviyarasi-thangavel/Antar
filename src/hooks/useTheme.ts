import { THEMES, type Palette, type ResolvedTheme, type ThemeMode } from "@/constants/themes";
import { useThemeStore } from "@/stores/themeStore";

interface UseThemeReturn {
  colors: Palette;
  mode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setMode: (mode: ThemeMode) => void;
}

export default function useTheme(): UseThemeReturn {
  const mode = useThemeStore((s) => s.mode);
  const resolvedTheme = useThemeStore((s) => s.resolvedTheme);
  const setMode = useThemeStore((s) => s.setMode);

  return {
    colors: THEMES[resolvedTheme],
    mode,
    resolvedTheme,
    setMode,
  };
}
