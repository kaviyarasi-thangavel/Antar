import { useEffect } from "react";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { View } from "react-native";

import Icon from "@/components/ui/Icon";
import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { RADIUS, SPACING } from "@/constants/spacing";

export type { ToastConfig, ToastType } from "@/stores/toastStore";

import type { ToastConfig, ToastType } from "@/stores/toastStore";

interface ToastProps {
  config: ToastConfig | null;
  onDismiss: () => void;
}

function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  if (h.length !== 6) return hex;
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function Toast({ config, onDismiss }: ToastProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const translateY = useSharedValue(-100);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (!config) return;
    const duration = config.duration ?? 2800;

    translateY.value = withTiming(0, { duration: 250 });
    opacity.value = withTiming(1, { duration: 250 });

    const timer = setTimeout(() => {
      translateY.value = withTiming(-100, { duration: 250 });
      opacity.value = withTiming(0, { duration: 250 }, (finished) => {
        if (finished) runOnJS(onDismiss)();
      });
    }, duration);

    return () => clearTimeout(timer);
  }, [config, onDismiss, opacity, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  if (!config) return null;

  const TOAST_STYLES: Record<ToastType, { color: string; icon: string }> = {
    success: { color: colors.success, icon: "CheckCircle2" },
    error: { color: colors.danger, icon: "AlertCircle" },
    warning: { color: colors.accentWarm, icon: "AlertTriangle" },
    info: { color: colors.accentPrimary, icon: "Info" },
    welcome: { color: colors.accentPrimary, icon: "Sparkles" },
    // Calm media/network errors — teal accent (consistent with CheckNetwork),
    // never the coral danger color. Keeps the alert affordance, drops the alarm.
    calm: { color: colors.accentPrimary, icon: "AlertCircle" },
  };

  const style = TOAST_STYLES[config.type];

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          top: insets.top + 8,
          left: 0,
          right: 0,
          alignItems: "center",
          zIndex: 1000,
        },
        animatedStyle,
      ]}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: SPACING.sm,
          paddingHorizontal: SPACING.md,
          paddingVertical: SPACING.sm + 2,
          borderRadius: RADIUS.full,
          backgroundColor: colors.bgSurface1,
          borderWidth: 1,
          borderColor: hexToRgba(style.color, 0.38),
          shadowColor: "#000",
          shadowOpacity: 0.2,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 4 },
          elevation: 6,
          maxWidth: "90%",
        }}
      >
        <View
          style={{
            width: 24,
            height: 24,
            borderRadius: 12,
            backgroundColor: hexToRgba(style.color, 0.12),
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name={style.icon} size="xs" color={style.color} />
        </View>
        <Text variant="bodySm" color={colors.textHigh} style={{ flex: 1 }}>
          {config.message}
        </Text>
      </View>
    </Animated.View>
  );
}
