import { useCallback } from "react";
import { View } from "react-native";
import { WifiOff } from "lucide-react-native";
import { useFocusEffect } from "expo-router";

import Button from "@/components/ui/Button";
import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { useNetworkStore } from "@/stores/networkStore";
import { ICON_STROKE } from "@/constants/icons";
import { SPACING } from "@/constants/spacing";

interface Props {
  title?: string;
  subtitle?: string;
  onRetry?: () => void;
}

/**
 * Calm full-screen "you're offline" state for features that need a connection.
 * Accent teal only — never red. Renders a retry action when onRetry is given.
 */
export default function CheckNetwork({
  title = "You're offline",
  subtitle = "This part of Antar needs a connection.",
  onRetry,
}: Props) {
  const { colors } = useTheme();

  // Register this gate so OfflineBanner suppresses itself while it's shown.
  // Focus-scoped (not plain mount) because tab screens stay mounted when
  // blurred — a mount-only signal would keep suppressing the banner on other
  // tabs after you navigate away from a gated screen. Cleanup pairs with the
  // focus callback, so a strict-mode double-invoke stays balanced.
  useFocusEffect(
    useCallback(() => {
      const { acquireGate, releaseGate } = useNetworkStore.getState();
      acquireGate();
      return releaseGate;
    }, []),
  );

  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: SPACING["3xl"],
        gap: SPACING.md,
      }}
    >
      <WifiOff
        size={40}
        color={colors.accentPrimary}
        strokeWidth={ICON_STROKE}
      />
      <Text variant="h2" align="center">
        {title}
      </Text>
      <Text variant="bodyLg" color={colors.textMid} align="center">
        {subtitle}
      </Text>
      {onRetry ? (
        <View style={{ marginTop: SPACING.sm }}>
          <Button label="Try again" onPress={onRetry} fullWidth={false} />
        </View>
      ) : null}
    </View>
  );
}
