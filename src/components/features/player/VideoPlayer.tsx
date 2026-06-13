import { useState } from "react";
import { Dimensions, Linking, Modal, Pressable, View } from "react-native";
import YoutubePlayer from "react-native-youtube-iframe";

import Icon from "@/components/ui/Icon";
import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { useIsOffline } from "@/stores/networkStore";
import { MEDIA_COPY } from "@/constants/mediaCopy";
import { classifyMediaError } from "@/lib/utils/mediaError";
import { RADIUS, SPACING } from "@/constants/spacing";
import type { Recommendation } from "@/lib/recommendations/content";

interface VideoPlayerProps {
  recommendation: Recommendation | null;
  onClose: () => void;
}

export default function VideoPlayer({
  recommendation,
  onClose,
}: VideoPlayerProps) {
  const { colors } = useTheme();
  const isOffline = useIsOffline();
  const [playerError, setPlayerError] = useState(false);

  // Same isOffline-primary rule as audio: offline → network copy; online +
  // playback failed → the video itself is unavailable.
  const fallbackMessage =
    classifyMediaError(null, isOffline) === "network"
      ? MEDIA_COPY.network
      : MEDIA_COPY.videoUnavailable;

  const screenWidth = Dimensions.get("window").width;
  const playerWidth = screenWidth - SPACING["2xl"] * 2;
  const playerHeight = (playerWidth * 9) / 16;

  if (!recommendation || !recommendation.youtubeId) return null;

  function handleOpenExternal() {
    if (recommendation?.youtubeId) {
      Linking.openURL(
        `https://www.youtube.com/watch?v=${recommendation.youtubeId}`,
      ).catch(() => {});
      onClose();
    }
  }

  return (
    <Modal
      animationType="slide"
      transparent
      visible={recommendation !== null}
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.85)",
          justifyContent: "center",
        }}
      >
        <Pressable
          onPress={() => {}}
          style={{ paddingHorizontal: SPACING["2xl"] }}
        >
          {/* Header */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: SPACING.md,
            }}
          >
            <View style={{ flex: 1, marginRight: SPACING.md }}>
              <Text
                variant="bodyEmphasis"
                color="#FFFFFF"
                numberOfLines={1}
                style={{
                  textShadowColor: "rgba(0,0,0,0.6)",
                  textShadowOffset: { width: 0, height: 1 },
                  textShadowRadius: 3,
                }}
              >
                {recommendation.title}
              </Text>
              <Text variant="caption" color="rgba(255,255,255,0.75)">
                {recommendation.duration}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Close video"
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: "rgba(255,255,255,0.15)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="X" size="md" color="#FFFFFF" />
            </Pressable>
          </View>

          {/* Player */}
          <View
            style={{
              borderRadius: RADIUS.lg,
              overflow: "hidden",
              backgroundColor: "#000",
            }}
          >
            {!playerError ? (
              <YoutubePlayer
                height={playerHeight}
                width={playerWidth}
                play={true}
                videoId={recommendation.youtubeId}
                onError={() => setPlayerError(true)}
              />
            ) : (
              <View
                style={{
                  height: playerHeight,
                  alignItems: "center",
                  justifyContent: "center",
                  padding: SPACING.lg,
                }}
              >
                <Icon name="PlayCircle" size="xl" color="#FFFFFF" />
                <Text
                  variant="bodySm"
                  color="#FFFFFF"
                  align="center"
                  style={{ marginTop: SPACING.sm }}
                >
                  {fallbackMessage}
                </Text>
                <Pressable
                  onPress={handleOpenExternal}
                  style={{
                    marginTop: SPACING.md,
                    paddingHorizontal: SPACING.lg,
                    paddingVertical: SPACING.sm,
                    backgroundColor: colors.accentPrimary,
                    borderRadius: RADIUS.full,
                  }}
                >
                  <Text variant="bodyEmphasis" color={colors.bgBase}>
                    Watch on YouTube
                  </Text>
                </Pressable>
              </View>
            )}
          </View>

          {/* External link */}
          <Pressable
            onPress={handleOpenExternal}
            accessibilityRole="link"
            accessibilityLabel="Open in YouTube"
            style={{
              alignSelf: "center",
              marginTop: SPACING.md,
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.xs,
            }}
          >
            <Icon
              name="ExternalLink"
              size="xs"
              color="rgba(255,255,255,0.6)"
            />
            <Text variant="caption" color="rgba(255,255,255,0.6)">
              Open in YouTube
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
