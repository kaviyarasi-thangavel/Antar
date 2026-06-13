import { useCallback, useState } from "react";
import { Image, Platform, Pressable, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import Icon from "@/components/ui/Icon";
import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { usePressScale } from "@/hooks/usePressScale";
import { RADIUS, SPACING } from "@/constants/spacing";
import { usePlayerStore } from "@/stores/playerStore";
import type { Recommendation } from "@/lib/recommendations/content";

interface AudioRowProps {
  recommendation: Recommendation;
  onPress?: (rec: Recommendation) => void;
}

function safeHaptic(impact: () => Promise<unknown>): void {
  if (Platform.OS === "web") return;
  impact().catch(() => {});
}

export default function AudioRow({ recommendation, onPress }: AudioRowProps) {
  const { colors } = useTheme();

  // Broken-thumbnail fallback → coverColor placeholder (keyed on the uri).
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const showImage =
    !!recommendation.coverImage && failedUri !== recommendation.coverImage;

  const { animatedStyle, onPressIn, onPressOut } = usePressScale({ to: 0.98 });

  const handlePress = useCallback(() => {
    safeHaptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
    if (onPress) onPress(recommendation);
    else usePlayerStore.getState().play(recommendation);
  }, [onPress, recommendation]);

  // Live "currently playing" state — highlights row + swaps icon to pause.
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isThisTrack = currentTrack?.id === recommendation.id;
  const showPause = isThisTrack && isPlaying;

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={handlePress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        accessibilityRole="button"
        accessibilityLabel={`${showPause ? "Pause" : "Play"} ${recommendation.title}, ${recommendation.duration}`}
        accessibilityState={{ selected: isThisTrack }}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: SPACING.md,
          padding: SPACING.sm,
          borderRadius: RADIUS.lg,
          backgroundColor: isThisTrack
            ? colors.bgSurface2
            : colors.bgSurface1,
          borderWidth: 1,
          borderColor: isThisTrack
            ? colors.accentPrimary
            : colors.borderSubtle,
        }}
      >
        {/* Thumbnail */}
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: RADIUS.md,
            overflow: "hidden",
            backgroundColor: recommendation.coverColor,
          }}
        >
          {showImage ? (
            <Image
              source={{ uri: recommendation.coverImage! }}
              style={StyleSheet.absoluteFillObject}
              resizeMode="cover"
              onError={() => setFailedUri(recommendation.coverImage ?? null)}
            />
          ) : null}
          <View
            style={[
              StyleSheet.absoluteFillObject,
              {
                backgroundColor: recommendation.coverColor,
                opacity: showImage ? 0.25 : 1,
                alignItems: "center",
                justifyContent: "center",
              },
            ]}
          >
            <Icon name="Music" size="sm" color={colors.textHigh} />
          </View>
        </View>

        {/* Title + meta */}
        <View style={{ flex: 1 }}>
          <Text
            variant="bodyEmphasis"
            color={colors.textHigh}
            numberOfLines={1}
          >
            {recommendation.title}
          </Text>
          <Text
            variant="caption"
            color={colors.textMid}
            style={{ marginTop: 2 }}
          >
            {recommendation.duration} · Audio
          </Text>
        </View>

        {/* Play / pause */}
        <View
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
            name={showPause ? "Pause" : "Play"}
            size="sm"
            color={colors.bgBase}
            fill={colors.bgBase}
          />
        </View>
      </Pressable>
    </Animated.View>
  );
}
