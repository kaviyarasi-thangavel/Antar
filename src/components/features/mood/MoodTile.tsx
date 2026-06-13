import { useCallback, useEffect } from "react";
import { Platform, Pressable } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import Icon from "@/components/ui/Icon";
import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { usePressScale } from "@/hooks/usePressScale";
import { RADIUS, SPACING } from "@/constants/spacing";
import { DURATION } from "@/constants/motion";
import type { MoodDef } from "@/constants/moods";

interface MoodTileProps {
  mood: MoodDef;
  isHighlighted: boolean;
  onPress: () => void;
}

function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  if (h.length !== 6) return hex;
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function MoodTile({
  mood,
  isHighlighted,
  onPress,
}: MoodTileProps) {
  const { colors } = useTheme();
  const moodColor = colors[mood.colorKey];

  // Color endpoints precomputed on the JS thread; the worklet just interpolates.
  const tileBgOn = withAlpha(moodColor, 0.1);
  const iconBgOff = withAlpha(moodColor, 0.09);
  const iconBgOn = withAlpha(moodColor, 0.19);

  // Press-scale source comes from the shared hook. We take the RAW `scale`
  // value (aliased to pressScale) so it can still be COMPOSED with selectPulse
  // in the single transform below, and reuse the hook's onPressIn (0.94 @
  // DURATION.press — identical to before). The release stays bespoke: MoodTile
  // deliberately eases out over 150ms, slower than the hook's 100ms.
  const { scale: pressScale, onPressIn } = usePressScale({ to: 0.94 });
  const selectPulse = useSharedValue(1);
  const glowScale = useSharedValue(1);
  const iconFloat = useSharedValue(0);
  // 0 → unselected, 1 → selected. Animated so color/border fade (no hard snap).
  const highlight = useSharedValue(isHighlighted ? 1 : 0);

  useEffect(() => {
    highlight.value = withTiming(isHighlighted ? 1 : 0, {
      duration: 260,
      easing: Easing.out(Easing.ease),
    });
    if (isHighlighted) {
      // Quick, gentle scale pop on becoming selected (~200ms total).
      selectPulse.value = withSequence(
        withTiming(1.08, { duration: DURATION.fast, easing: Easing.out(Easing.ease) }),
        withTiming(1, { duration: 150, easing: Easing.out(Easing.ease) }),
      );
      // Soft breathing loop while selected.
      glowScale.value = withRepeat(
        withSequence(
          withTiming(1.06, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
          withTiming(1.0, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        false,
      );
      iconFloat.value = withRepeat(
        withSequence(
          withTiming(-2, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        false,
      );
    } else {
      cancelAnimation(glowScale);
      cancelAnimation(iconFloat);
      glowScale.value = withTiming(1, { duration: 300 });
      iconFloat.value = withTiming(0, { duration: 300 });
    }
    return () => {
      cancelAnimation(glowScale);
      cancelAnimation(iconFloat);
    };
  }, [isHighlighted, glowScale, iconFloat, highlight, selectPulse]);

  const handlePressOut = useCallback(() => {
    pressScale.value = withTiming(1, { duration: 150 });
  }, [pressScale]);

  const handlePress = useCallback(() => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    onPress();
  }, [onPress]);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value * selectPulse.value }],
    backgroundColor: interpolateColor(
      highlight.value,
      [0, 1],
      [colors.bgSurface1, tileBgOn],
    ),
    borderColor: interpolateColor(
      highlight.value,
      [0, 1],
      [colors.borderSubtle, moodColor],
    ),
  }));

  const iconWrapStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      highlight.value,
      [0, 1],
      [iconBgOff, iconBgOn],
    ),
    transform: [{ scale: glowScale.value }, { translateY: iconFloat.value }],
  }));

  return (
    <Animated.View
      style={[
        { flex: 1, borderRadius: RADIUS.lg, borderWidth: 1 },
        containerStyle,
      ]}
    >
      <Pressable
        onPress={handlePress}
        onPressIn={onPressIn}
        onPressOut={handlePressOut}
        accessibilityRole="button"
        accessibilityLabel={`Log mood: ${mood.label}`}
        accessibilityState={{ selected: isHighlighted }}
        style={{
          alignItems: "center",
          justifyContent: "center",
          paddingVertical: SPACING.md,
          borderRadius: RADIUS.lg,
          gap: SPACING.xs,
        }}
      >
        <Animated.View
          style={[
            {
              width: 44,
              height: 44,
              borderRadius: 22,
              alignItems: "center",
              justifyContent: "center",
            },
            iconWrapStyle,
          ]}
        >
          <Icon name={mood.iconName} size="md" color={moodColor} />
        </Animated.View>
        <Text
          variant="caption"
          color={isHighlighted ? colors.textHigh : colors.textMid}
        >
          {mood.label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
