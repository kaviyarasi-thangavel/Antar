import { useCallback } from "react";
import {
  Pressable as RNPressable,
  type PressableProps as RNPressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { usePressScale } from "@/hooks/usePressScale";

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

// `style` and the press transform are applied to the Pressable node ITSELF, so
// flex/width/stretch land on the real layout + touch target. This makes the
// component a true drop-in for any tappable (fixed-size OR flex/full-width).
const AnimatedPressableBase = Animated.createAnimatedComponent(RNPressable);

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
  const { animatedStyle, onPressIn, onPressOut } = usePressScale({
    enabled: scaleOnPress && !disabled,
  });

  const handlePress = useCallback(() => {
    if (disabled) return;
    if (haptic !== "none") {
      Haptics.impactAsync(HAPTIC_MAP[haptic]).catch(() => {});
    }
    onPress();
  }, [disabled, haptic, onPress]);

  return (
    <AnimatedPressableBase
      onPress={handlePress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={[{ opacity: disabled ? 0.5 : 1 }, style, animatedStyle]}
      {...rest}
    >
      {children}
    </AnimatedPressableBase>
  );
}
