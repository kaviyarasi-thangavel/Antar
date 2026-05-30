import { useCallback } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";

import Text from "@/components/ui/Text";
import Icon from "@/components/ui/Icon";
import useTheme from "@/hooks/useTheme";
import { RADIUS, SPACING } from "@/constants/spacing";
import { FONTS } from "@/constants/typography";
import type { Recommendation } from "@/lib/recommendations/content";
import { usePlayerStore } from "@/stores/playerStore";
import { useVideoStore } from "@/stores/videoStore";

interface MediaCardProps {
  recommendation: Recommendation;
  variant?: "compact" | "featured";
  onPress?: (rec: Recommendation) => void;
}

export default function MediaCard({
  recommendation,
  variant = "compact",
  onPress,
}: MediaCardProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = useCallback(() => {
    scale.value = withTiming(0.97, { duration: 100 });
  }, [scale]);

  const handlePressOut = useCallback(() => {
    scale.value = withTiming(1, { duration: 100 });
  }, [scale]);

  const handlePress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (onPress) {
      onPress(recommendation);
      return;
    }
    if (recommendation.type === "video") {
      useVideoStore.getState().openVideo(recommendation);
    } else {
      usePlayerStore.getState().play(recommendation);
    }
  }, [onPress, recommendation]);

  const isFeatured = variant === "featured";

  const containerStyle = isFeatured
    ? {
        width: "100%" as const,
        height: 220,
        borderRadius: RADIUS["2xl"],
        overflow: "hidden" as const,
      }
    : {
        width: 120,
        height: 140,
        borderRadius: RADIUS.lg,
        overflow: "hidden" as const,
      };

  // Scaled values for the two variants
  const playSize = isFeatured ? 56 : 32;
  const playRadius = playSize / 2;
  const playIconSize = isFeatured ? "xl" : "sm";

  const badgePadH = isFeatured ? SPACING.sm : SPACING.xs;
  const badgePadV = isFeatured ? SPACING.xs : 2;
  const badgeIconSize = isFeatured ? "sm" : "xs";
  const badgeTextVariant = isFeatured ? "caption" : "micro";

  const ytPadH = isFeatured ? SPACING.sm : 4;
  const ytPadV = isFeatured ? 4 : 2;
  const ytRadius = isFeatured ? RADIUS.sm : 4;
  const ytFontSize = isFeatured ? 11 : 9;

  const stripPadH = isFeatured ? SPACING.lg : SPACING.sm;
  const stripPadV = isFeatured ? SPACING.md : SPACING.sm;
  const titleVariant = isFeatured ? "h2" : "bodyEmphasis";
  const durationVariant = isFeatured ? "bodySm" : "micro";
  const durationMargin = isFeatured ? SPACING.xs : 4;

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessibilityRole="button"
      accessibilityLabel={`${recommendation.title}, ${recommendation.duration}, ${recommendation.type}`}
      style={containerStyle}
    >
      <Animated.View
        style={[
          {
            width: "100%",
            height: "100%",
            position: "relative",
            backgroundColor:
              recommendation.coverImage
                ? colors.bgSurface2
                : recommendation.coverColor ?? colors.bgSurface2,
          },
          animatedStyle,
        ]}
      >
        {/* Cover image (if any) */}
        {recommendation.coverImage ? (
          <Image
            source={{ uri: recommendation.coverImage }}
            style={StyleSheet.absoluteFillObject}
            resizeMode="cover"
            onError={(e) =>
              console.warn(
                "[media-image]",
                recommendation.title,
                recommendation.coverImage,
                e.nativeEvent?.error,
              )
            }
          />
        ) : null}

        {/* Color overlay — semi-transparent over image, full color if no image */}
        <View
          style={[
            StyleSheet.absoluteFillObject,
            {
              backgroundColor:
                recommendation.coverColor ?? colors.bgSurface2,
              opacity: recommendation.coverImage ? 0.3 : 1,
            },
          ]}
        />

        {/* Type badge — top left */}
        <View
          style={{
            position: "absolute",
            top: SPACING.sm,
            left: SPACING.sm,
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            paddingHorizontal: badgePadH,
            paddingVertical: badgePadV,
            borderRadius: RADIUS.sm,
            backgroundColor: "rgba(0,0,0,0.4)",
            zIndex: 2,
          }}
        >
          <Icon
            name={recommendation.type === "audio" ? "Volume2" : "Play"}
            size={badgeIconSize}
            color={colors.textHigh}
          />
          <Text variant={badgeTextVariant} uppercase color={colors.textHigh}>
            {recommendation.type === "audio" ? "Audio" : "Video"}
          </Text>
        </View>

        {/* YT badge — top right (video only) */}
        {recommendation.type === "video" ? (
          <View
            style={{
              position: "absolute",
              top: SPACING.sm,
              right: SPACING.sm,
              paddingHorizontal: ytPadH,
              paddingVertical: ytPadV,
              borderRadius: ytRadius,
              backgroundColor: "#FF0000",
              zIndex: 2,
            }}
          >
            <Text
              color="#FFFFFF"
              style={{
                fontFamily: FONTS.bodySemibold,
                fontSize: ytFontSize,
                lineHeight: ytFontSize + 2,
                letterSpacing: 0.5,
              }}
            >
              YT
            </Text>
          </View>
        ) : null}

        {/* Bottom gradient strip with title + duration */}
        <LinearGradient
          colors={["transparent", "rgba(0,0,0,0.85)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            paddingHorizontal: stripPadH,
            paddingVertical: stripPadV,
            paddingTop: stripPadV + SPACING.sm,
          }}
        >
          <Text
            variant={titleVariant}
            color={colors.textHigh}
            numberOfLines={2}
            style={{ paddingRight: playSize + SPACING.sm }}
          >
            {recommendation.title}
          </Text>
          <Text
            variant={durationVariant}
            color={colors.textHigh}
            style={{ marginTop: durationMargin, opacity: 0.85 }}
          >
            {recommendation.duration}
          </Text>
        </LinearGradient>

        {/* Play button — bottom right */}
        <View
          style={{
            position: "absolute",
            bottom: SPACING.sm,
            right: SPACING.sm,
            width: playSize,
            height: playSize,
            borderRadius: playRadius,
            backgroundColor: colors.accentPrimary,
            alignItems: "center",
            justifyContent: "center",
            zIndex: 2,
          }}
        >
          <Icon
            name="Play"
            size={playIconSize}
            color={colors.bgBase}
            fill={colors.bgBase}
          />
        </View>
      </Animated.View>
    </Pressable>
  );
}
