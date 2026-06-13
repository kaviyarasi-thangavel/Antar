import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Icon from "@/components/ui/Icon";
import Text from "@/components/ui/Text";
import { useGateActive, useIsUnreliable } from "@/stores/networkStore";
import { SPACING } from "@/constants/spacing";

// Explicit offline brand palette (not part of the theme tokens — these are the
// dedicated colors requested for the offline visual language).
const OFFLINE_BG = "#2D5A53";
const OFFLINE_FG = "#F4F1EC";

const CONTENT_HEIGHT = 36;
const DURATION = 240;

/**
 * Slim sticky banner pinned to the top of the app. Slides in whenever the
 * device loses internet and auto-hides the moment connectivity returns.
 * Not dismissible — it is purely a reflection of network state.
 */
export default function OfflineBanner() {
  const isUnreliable = useIsUnreliable();
  const gateActive = useGateActive();
  const insets = useSafeAreaInsets();

  // Suppress when a CheckNetwork gate is mounted on the focused screen — it
  // already says "offline", so the slim banner would be redundant. A
  // reachable-but-dead link (isUnreliable, but isOffline is false so no gate
  // renders) still gets the banner.
  const shouldShow = isUnreliable && !gateActive;

  // Keep the banner mounted through its exit animation, then unmount.
  const [rendered, setRendered] = useState(shouldShow);

  const hiddenY = -(CONTENT_HEIGHT + insets.top + 8);
  const translateY = useSharedValue(hiddenY);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (shouldShow) {
      setRendered(true);
      translateY.value = withTiming(0, { duration: DURATION });
      opacity.value = withTiming(1, { duration: DURATION });
    } else {
      translateY.value = withTiming(hiddenY, { duration: DURATION });
      opacity.value = withTiming(0, { duration: DURATION }, (finished) => {
        if (finished) runOnJS(setRendered)(false);
      });
    }
  }, [shouldShow, hiddenY, translateY, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  if (!rendered) return null;

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityRole="alert"
      accessibilityLabel="No internet connection"
      accessibilityLiveRegion="polite"
      style={[
        {
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 1001,
          backgroundColor: OFFLINE_BG,
          paddingTop: insets.top,
        },
        animatedStyle,
      ]}
    >
      <View
        style={{
          height: CONTENT_HEIGHT,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: SPACING.sm,
          paddingHorizontal: SPACING.lg,
        }}
      >
        <Icon name="WifiOff" size="sm" color={OFFLINE_FG} />
        <Text variant="bodySm" color={OFFLINE_FG}>
          No internet connection
        </Text>
      </View>
    </Animated.View>
  );
}
