import { useCallback } from "react";
import {
  Pressable as RNPressable,
  type PressableProps as RNPressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

type HapticStrength = "light" | "medium" | "heavy" | "none";

interface Props extends Omit<RNPressableProps, "style" | "onPress"> {
  onPress: () => void;
  haptic?: HapticStrength;
  scaleOnPress?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const HAPTIC_MAP: Record<Exclude<HapticStrength, "none">, Haptics.ImpactFeedbackStyle> = {
  light: Haptics.ImpactFeedbackStyle.Light,
  medium: Haptics.ImpactFeedbackStyle.Medium,
  heavy: Haptics.ImpactFeedbackStyle.Heavy,
};

export default function Pressable({
  onPress,
  haptic = "light",
  scaleOnPress = true,
  disabled = false,
  children,
  style,
  accessibilityLabel,
  ...rest
}: Props) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = useCallback(() => {
    if (!scaleOnPress || disabled) return;
    scale.value = withTiming(0.97, { duration: 100 });
  }, [scaleOnPress, disabled, scale]);

  const handlePressOut = useCallback(() => {
    if (!scaleOnPress || disabled) return;
    scale.value = withTiming(1, { duration: 100 });
  }, [scaleOnPress, disabled, scale]);

  const handlePress = useCallback(() => {
    if (disabled) return;
    if (haptic !== "none") {
      Haptics.impactAsync(HAPTIC_MAP[haptic]).catch(() => {});
    }
    onPress();
  }, [disabled, haptic, onPress]);

  return (
    <RNPressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      {...rest}
    >
      <Animated.View style={[{ opacity: disabled ? 0.5 : 1 }, style, animatedStyle]}>
        {children}
      </Animated.View>
    </RNPressable>
  );
}
