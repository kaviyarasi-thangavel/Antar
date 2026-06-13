import { useEffect, useState } from "react";
import { Image, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePathname } from "expo-router";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import Icon from "@/components/ui/Icon";
import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { RADIUS, SPACING } from "@/constants/spacing";
import { formatMs } from "@/lib/utils/audio";
import { usePlayerStore } from "@/stores/playerStore";
import { useToastStore } from "@/stores/toastStore";

const TAB_BAR_HEIGHT = 64;

export default function MiniPlayer() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();

  const isMiniVisible = usePlayerStore((s) => s.isMiniVisible);
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const positionMs = usePlayerStore((s) => s.positionMs);
  const durationMs = usePlayerStore((s) => s.durationMs);
  const lastError = usePlayerStore((s) => s.lastError);
  const lastErrorKey = usePlayerStore((s) => s.lastErrorKey);
  const clearError = usePlayerStore((s) => s.clearError);

  // Broken-thumbnail fallback → coverColor placeholder (keyed on the uri).
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const coverImage = currentTrack?.coverImage ?? null;
  const showImage = !!coverImage && failedUri !== coverImage;

  const translateY = useSharedValue(64);

  useEffect(() => {
    translateY.value = withTiming(isMiniVisible ? 0 : 64, { duration: 250 });
  }, [isMiniVisible, translateY]);

  // Global error surface — MiniPlayer is mounted once at the root. Calm (teal)
  // toast, and a stable dedupeKey so the two error paths for one dead track
  // (play() catch + status-callback error) collapse to exactly one toast.
  useEffect(() => {
    if (lastError) {
      useToastStore.getState().show({
        message: lastError,
        type: "calm",
        dedupeKey: lastErrorKey ?? undefined,
      });
      clearError();
    }
  }, [lastError, lastErrorKey, clearError]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  // Show the music bar only on Home ("/"). Hiding it elsewhere does NOT stop
  // playback — the Audio.Sound lives in playerStore, independent of this bar.
  if (!isMiniVisible || !currentTrack || pathname !== "/") return null;

  const bottomOffset = TAB_BAR_HEIGHT + insets.bottom;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        {
          position: "absolute",
          bottom: bottomOffset,
          left: 0,
          right: 0,
          zIndex: 50,
        },
        animatedStyle,
      ]}
    >
      <View
        style={{
          height: 64,
          backgroundColor: colors.bgSurface2,
          borderTopWidth: 1,
          borderTopColor: colors.borderSubtle,
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: SPACING.md,
          gap: SPACING.md,
        }}
      >
        {/* Cover thumbnail */}
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: RADIUS.sm,
            overflow: "hidden",
            backgroundColor: currentTrack.coverColor,
          }}
        >
          {showImage ? (
            <Image
              source={{ uri: currentTrack.coverImage! }}
              style={{ width: 48, height: 48 }}
              resizeMode="cover"
              onError={() => setFailedUri(currentTrack.coverImage ?? null)}
            />
          ) : null}
        </View>

        {/* Title + time */}
        <Pressable
          onPress={() => usePlayerStore.getState().openFullscreen()}
          accessibilityRole="button"
          accessibilityLabel={`Open fullscreen player for ${currentTrack.title}`}
          style={{ flex: 1 }}
        >
          <Text
            variant="bodyEmphasis"
            color={colors.textHigh}
            numberOfLines={1}
          >
            {currentTrack.title}
          </Text>
          <Text
            variant="caption"
            color={colors.textMid}
            style={{ marginTop: 2 }}
          >
            {formatMs(positionMs)} / {formatMs(durationMs)}
          </Text>
        </Pressable>

        {/* Play / pause */}
        <Pressable
          onPress={() => {
            if (isPlaying) usePlayerStore.getState().pause();
            else usePlayerStore.getState().resume();
          }}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? "Pause" : "Play"}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: colors.accentPrimary,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon
            name={isPlaying ? "Pause" : "Play"}
            size="sm"
            color={colors.bgBase}
            fill={colors.bgBase}
          />
        </Pressable>

        {/* Close */}
        <Pressable
          onPress={() => usePlayerStore.getState().closeMini()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Stop audio"
          style={{
            width: 32,
            height: 32,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name="X" size="sm" color={colors.textMid} />
        </Pressable>
      </View>
    </Animated.View>
  );
}
