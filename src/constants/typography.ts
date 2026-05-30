export const FONTS = {
  display: "PlusJakartaSans_700Bold",
  displaySemi: "PlusJakartaSans_600SemiBold",
  body: "Inter_400Regular",
  bodyMedium: "Inter_500Medium",
  bodySemibold: "Inter_600SemiBold",
} as const;

export const TYPE_SCALE = {
  display: {
    fontFamily: FONTS.display,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.5,
  },
  h1: {
    fontFamily: FONTS.display,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.3,
  },
  h2: {
    fontFamily: FONTS.displaySemi,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.2,
  },
  h3: {
    fontFamily: FONTS.displaySemi,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: 0,
  },
  bodyLg: {
    fontFamily: FONTS.body,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0,
  },
  body: {
    fontFamily: FONTS.body,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
  },
  bodyEmphasis: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
  },
  bodySm: {
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0,
  },
  caption: {
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0,
  },
  label: {
    fontFamily: FONTS.bodySemibold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.5,
  },
  micro: {
    fontFamily: FONTS.bodySemibold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 2,
  },
  button: {
    fontFamily: FONTS.bodySemibold,
    fontSize: 16,
    lineHeight: 20,
    letterSpacing: 0,
  },
  buttonSm: {
    fontFamily: FONTS.bodySemibold,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0,
  },
  numHero: {
    fontFamily: FONTS.display,
    fontSize: 48,
    lineHeight: 56,
    letterSpacing: -1,
  },
  numLg: {
    fontFamily: FONTS.displaySemi,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.5,
  },
  num: {
    fontFamily: FONTS.displaySemi,
    fontSize: 18,
    lineHeight: 22,
    letterSpacing: 0,
  },
} as const;

export type TypeVariant = keyof typeof TYPE_SCALE;
