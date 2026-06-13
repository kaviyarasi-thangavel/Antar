import { Easing } from "react-native-reanimated";

/**
 * Shared motion tokens — the single source for animation timing/feel.
 *
 * Durations sit in the calm 120–400ms band. Consume these instead of
 * hardcoding so timings stay consistent app-wide and can be tuned in one place.
 * (Loop/ambient durations like the splash arcs, skeleton shimmer, or breathing
 * phases are intentionally NOT tokens — they're feature-specific, not UI motion.)
 */
export const DURATION = {
  press: 100,
  fast: 120,
  base: 200,
  slow: 320,
  slower: 400,
} as const;

/**
 * Standard easing curves.
 * - standard:   most enter/settle motion (decelerate).
 * - emphasized: symmetric, slightly stronger ease for deliberate motion.
 * - linear:     continuous motion (spinners, rotations).
 */
export const EASING = {
  standard: Easing.out(Easing.cubic),
  emphasized: Easing.inOut(Easing.cubic),
  linear: Easing.linear,
} as const;
