import { useCallback } from "react";
import {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { DURATION } from "@/constants/motion";

interface UsePressScaleOptions {
  /**
   * Target scale while pressed. Default 0.97. Parametrized so each consumer
   * keeps its EXACT current value (Button/MediaCard 0.97, AudioRow 0.98,
   * MoodTile 0.94) — the hook does not standardize them.
   */
  to?: number;
  /** When false, press does nothing (e.g. disabled / loading). Default true. */
  enabled?: boolean;
}

/**
 * The single source of the scale-on-press feedback. Returns:
 * - `scale`: the shared value, for consumers that compose it with other
 *   transforms (e.g. MoodTile multiplies it by its select-pulse).
 * - `animatedStyle`: a ready-made `{ transform: [{ scale }] }` for the common case.
 * - `onPressIn` / `onPressOut`: handlers timed with DURATION.press.
 *
 * Consumed by AnimatedPressable and the bespoke-animated components so the
 * press-scale logic lives in exactly one place.
 */
export function usePressScale({
  to = 0.97,
  enabled = true,
}: UsePressScaleOptions = {}) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const onPressIn = useCallback(() => {
    if (!enabled) return;
    scale.value = withTiming(to, { duration: DURATION.press });
  }, [enabled, to, scale]);

  const onPressOut = useCallback(() => {
    if (!enabled) return;
    scale.value = withTiming(1, { duration: DURATION.press });
  }, [enabled, to, scale]);

  return { scale, animatedStyle, onPressIn, onPressOut };
}
