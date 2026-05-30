export const ICON_SIZE = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 22,
  xl: 28,
  "2xl": 32,
} as const;

export const ICON_STROKE = 1.75;

export type IconSize = keyof typeof ICON_SIZE;
