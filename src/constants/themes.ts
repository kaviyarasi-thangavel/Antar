export type ThemeMode = "dark" | "light" | "system";
export type ResolvedTheme = "dark" | "light";

export const DARK_PALETTE = {
  bgBase: "#0A1520",
  bgSurface1: "#112030",
  bgSurface2: "#1A2C3F",
  bgElevated: "#243A52",

  accentPrimary: "#4FD1C5",
  accentPrimaryHover: "#6BDDD3",
  accentPrimaryDim: "#2C8F86",
  accentWarm: "#F4B860",

  textHigh: "#EDF4F2",
  textMid: "#9AB0B8",
  textLow: "#5F7580",

  moodCalm: "#6BB6C4",
  moodStressed: "#F08070",
  moodAnxious: "#F4B860",
  moodHappy: "#7ED4A8",
  moodAngry: "#E06868",
  moodTired: "#8FA0C4",

  danger: "#F08070",
  success: "#7ED4A8",

  borderSubtle: "rgba(237, 244, 242, 0.08)",
  borderDefault: "rgba(237, 244, 242, 0.14)",
} as const;

export const LIGHT_PALETTE = {
  bgBase: "#FAF7F2",
  bgSurface1: "#FFFFFF",
  bgSurface2: "#F0EAE0",
  bgElevated: "#FFFFFF",

  accentPrimary: "#14A89A",
  accentPrimaryHover: "#0F8F82",
  accentPrimaryDim: "#7FCBC2",
  accentWarm: "#C88830",

  textHigh: "#0E2530",
  textMid: "#4A6470",
  textLow: "#7A8E98",

  moodCalm: "#3A8FA0",
  moodStressed: "#D45A4A",
  moodAnxious: "#C88830",
  moodHappy: "#4FA878",
  moodAngry: "#B84A40",
  moodTired: "#5870A0",

  danger: "#D45A4A",
  success: "#4FA878",

  borderSubtle: "rgba(14, 37, 48, 0.08)",
  borderDefault: "rgba(14, 37, 48, 0.14)",
} as const;

export type PaletteColor = keyof typeof DARK_PALETTE;
export type Palette = Record<PaletteColor, string>;

export const THEMES: Record<ResolvedTheme, Palette> = {
  dark: DARK_PALETTE,
  light: LIGHT_PALETTE,
};
