import { useCallback } from "react";
import {
  ActivityIndicator,
  Pressable as RNPressable,
  View,
  type ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { RADIUS } from "@/constants/spacing";

type Variant = "primary" | "secondary" | "ghost";
type Size = "md" | "sm";

interface Props {
  variant?: Variant;
  size?: Size;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  fullWidth?: boolean;
  accessibilityLabel?: string;
}

export default function Button({
  variant = "primary",
  size = "md",
  label,
  onPress,
  disabled = false,
  loading = false,
  leadingIcon,
  trailingIcon,
  fullWidth = true,
  accessibilityLabel,
}: Props) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const isInert = disabled || loading;

  const handlePressIn = useCallback(() => {
    if (isInert) return;
    scale.value = withTiming(0.97, { duration: 100 });
  }, [isInert, scale]);

  const handlePressOut = useCallback(() => {
    if (isInert) return;
    scale.value = withTiming(1, { duration: 100 });
  }, [isInert, scale]);

  const handlePress = useCallback(() => {
    if (isInert) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress();
  }, [isInert, onPress]);

  const bgColor =
    variant === "primary"
      ? colors.accentPrimary
      : variant === "secondary"
      ? colors.bgSurface1
      : "transparent";

  const textColor =
    variant === "primary"
      ? colors.bgBase
      : variant === "secondary"
      ? colors.textHigh
      : colors.accentPrimary;

  const height = size === "md" ? 52 : 40;
  const paddingHorizontal = size === "md" ? 24 : 16;
  const borderRadius = size === "md" ? RADIUS.lg : RADIUS.md;
  const textVariant = size === "md" ? "button" : "buttonSm";

  const inner: ViewStyle = {
    height,
    paddingHorizontal,
    borderRadius,
    backgroundColor: bgColor,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    opacity: disabled ? 0.5 : 1,
  };

  const outer: ViewStyle = {
    width: fullWidth ? "100%" : undefined,
    alignSelf: fullWidth ? undefined : "flex-start",
  };

  return (
    <RNPressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={isInert}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="button"
      accessibilityState={{ disabled: isInert, busy: loading }}
      style={outer}
    >
      <Animated.View style={[inner, animatedStyle]}>
        {loading ? (
          <ActivityIndicator size="small" color={textColor} />
        ) : (
          <>
            {leadingIcon ? (
              <View style={{ marginRight: 8 }}>{leadingIcon}</View>
            ) : null}
            <Text variant={textVariant} color={textColor}>
              {label}
            </Text>
            {trailingIcon ? (
              <View style={{ marginLeft: 8 }}>{trailingIcon}</View>
            ) : null}
          </>
        )}
      </Animated.View>
    </RNPressable>
  );
}
