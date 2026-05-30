import { useCallback, useEffect } from "react";
import { Platform, Pressable } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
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
import { RADIUS, SPACING } from "@/constants/spacing";
import type { MoodDef } from "@/constants/moods";

interface MoodTileProps {
  mood: MoodDef;
  isHighlighted: boolean;
  onPress: () => void;
}

export default function MoodTile({
  mood,
  isHighlighted,
  onPress,
}: MoodTileProps) {
  const { colors } = useTheme();
  const moodColor = colors[mood.colorKey];

  const pressScale = useSharedValue(1);
  const glowScale = useSharedValue(1);
  const iconFloat = useSharedValue(0);

  // Gentle breathing loop — only on the highlighted mood.
  useEffect(() => {
    if (isHighlighted) {
      glowScale.value = withRepeat(
        withSequence(
          withTiming(1.06, {
            duration: 1800,
            easing: Easing.inOut(Easing.ease),
          }),
          withTiming(1.0, {
            duration: 1800,
            easing: Easing.inOut(Easing.ease),
          }),
        ),
        -1,
        false,
      );
      iconFloat.value = withRepeat(
        withSequence(
          withTiming(-2, {
            duration: 1800,
            easing: Easing.inOut(Easing.ease),
          }),
          withTiming(0, {
            duration: 1800,
            easing: Easing.inOut(Easing.ease),
          }),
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
  }, [isHighlighted, glowScale, iconFloat]);

  const handlePressIn = useCallback(() => {
    pressScale.value = withTiming(0.94, { duration: 100 });
  }, [pressScale]);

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
    transform: [{ scale: pressScale.value }],
  }));

  const iconWrapStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: glowScale.value },
      { translateY: iconFloat.value },
    ],
  }));

  return (
    <Animated.View style={[{ flex: 1 }, containerStyle]}>
      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        accessibilityRole="button"
        accessibilityLabel={`Log mood: ${mood.label}`}
        accessibilityState={{ selected: isHighlighted }}
        style={{
          alignItems: "center",
          justifyContent: "center",
          paddingVertical: SPACING.md,
          borderRadius: RADIUS.lg,
          backgroundColor: isHighlighted
            ? moodColor + "1A"
            : colors.bgSurface1,
          borderWidth: 1,
          borderColor: isHighlighted ? moodColor : colors.borderSubtle,
          gap: SPACING.xs,
        }}
      >
        <Animated.View
          style={[
            {
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: moodColor + (isHighlighted ? "30" : "18"),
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
