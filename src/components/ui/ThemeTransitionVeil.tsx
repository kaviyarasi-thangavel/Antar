import { useEffect, useRef } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import useTheme from "@/hooks/useTheme";
import { DURATION, EASING } from "@/constants/motion";

/**
 * Softens the Dark/Light swap. The actual color change stays instant underneath;
 * this just drops a full-screen veil in the OUTGOING background color over the
 * top at the moment of the switch and fades it out, so the change reads as a
 * gentle crossfade instead of a hard snap.
 *
 * Deliberately the cheap "overlay-veil" approach — one opacity animation, NO
 * per-property color interpolation across the tree (that's high-risk on low-end
 * Android). pointerEvents="none" so it never blocks taps.
 */
export default function ThemeTransitionVeil() {
  const { colors, resolvedTheme } = useTheme();

  const opacity = useSharedValue(0);
  // backgroundColor is a plain string set on the UI thread — NOT interpolated.
  const veilColor = useSharedValue(colors.bgBase);

  // Seeded with the current values, so the first effect run is a no-op — the
  // veil never fires on launch, only on an actual theme change.
  const prevThemeRef = useRef(resolvedTheme);
  const prevBgRef = useRef(colors.bgBase);

  useEffect(() => {
    if (prevThemeRef.current !== resolvedTheme) {
      // Cover with the previous theme's background, then fade to reveal the new.
      veilColor.value = prevBgRef.current;
      opacity.value = 1;
      opacity.value = withTiming(0, {
        duration: DURATION.base,
        easing: EASING.standard,
      });
    }
    prevThemeRef.current = resolvedTheme;
    prevBgRef.current = colors.bgBase;
  }, [resolvedTheme, colors.bgBase, opacity, veilColor]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    backgroundColor: veilColor.value,
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { zIndex: 9999 }, animatedStyle]}
    />
  );
}
