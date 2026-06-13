import { useState } from "react";
import { Image, Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Slider from "@react-native-community/slider";

import Icon from "@/components/ui/Icon";
import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { RADIUS, SPACING } from "@/constants/spacing";
import { formatMs } from "@/lib/utils/audio";
import { usePlayerStore } from "@/stores/playerStore";

function darken(hex: string, amount = 0.25): string {
  const h = hex.replace("#", "");
  if (h.length !== 6) return hex;
  const r = Math.max(0, Math.round(parseInt(h.substring(0, 2), 16) * (1 - amount)));
  const g = Math.max(0, Math.round(parseInt(h.substring(2, 4), 16) * (1 - amount)));
  const b = Math.max(0, Math.round(parseInt(h.substring(4, 6), 16) * (1 - amount)));
  return `rgb(${r}, ${g}, ${b})`;
}

export default function FullscreenPlayer() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const isFullscreenOpen = usePlayerStore((s) => s.isFullscreenOpen);
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const positionMs = usePlayerStore((s) => s.positionMs);
  const durationMs = usePlayerStore((s) => s.durationMs);

  const [isDragging, setIsDragging] = useState(false);
  const [dragValue, setDragValue] = useState(0);
  const [failedUri, setFailedUri] = useState<string | null>(null);

  const closeFullscreen = () => usePlayerStore.getState().closeFullscreen();

  // No track → render nothing rather than a blank modal. A failed load clears
  // currentTrack and closes fullscreen, so this also avoids a stuck empty screen.
  if (!currentTrack) return null;

  const coverColor = currentTrack.coverColor || colors.bgSurface2;
  const coverDarker = darken(coverColor, 0.2);
  const coverImage = currentTrack.coverImage;
  const showImage = !!coverImage && failedUri !== coverImage;
  const displayedPositionMs = isDragging ? dragValue : positionMs;

  return (
    <Modal
      animationType="slide"
      presentationStyle="fullScreen"
      transparent={false}
      visible={isFullscreenOpen}
      onRequestClose={closeFullscreen}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: coverColor,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        }}
      >
        <View
          style={{
            flex: 1,
            paddingHorizontal: SPACING["2xl"],
          }}
        >
          {/* Header */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingTop: SPACING.md,
            }}
          >
            <Pressable
              onPress={closeFullscreen}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Minimize player"
              style={{
                width: 44,
                height: 44,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="ChevronDown" size="lg" color={colors.textHigh} />
            </Pressable>
            <Pressable
              onPress={() => console.log("[fullscreen-player] more menu")}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="More options"
              style={{
                width: 44,
                height: 44,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="MoreHorizontal" size="lg" color={colors.textHigh} />
            </Pressable>
          </View>

          <View style={{ flex: 1 }} />

          {/* Cover art */}
          <View style={{ alignItems: "center" }}>
            <View
              style={{
                width: 280,
                height: 280,
                borderRadius: RADIUS["2xl"],
                overflow: "hidden",
                backgroundColor: coverDarker,
              }}
            >
              {showImage ? (
                <Image
                  source={{ uri: coverImage! }}
                  style={StyleSheet.absoluteFillObject}
                  resizeMode="cover"
                  onError={() => setFailedUri(coverImage ?? null)}
                />
              ) : null}
              <View
                style={[
                  StyleSheet.absoluteFillObject,
                  {
                    backgroundColor: coverDarker,
                    opacity: showImage ? 0.4 : 1,
                  },
                ]}
              />
              <View
                style={[
                  StyleSheet.absoluteFillObject,
                  { alignItems: "center", justifyContent: "center" },
                ]}
              >
                <View style={{ opacity: 0.5 }}>
                  <Icon
                    name="Play"
                    size="2xl"
                    color={colors.textHigh}
                    fill={colors.textHigh}
                  />
                </View>
              </View>
            </View>
          </View>

          <View style={{ height: SPACING["2xl"] }} />

          {/* Track info */}
          <View>
            <Text
              variant="h1"
              color={colors.textHigh}
              align="center"
              numberOfLines={2}
            >
              {currentTrack.title}
            </Text>
            <Text
              variant="bodyLg"
              color={colors.textMid}
              align="center"
              style={{ marginTop: SPACING.xs }}
            >
              {currentTrack.type === "audio" ? "Audio" : "Video"}
            </Text>
          </View>

          <View style={{ height: SPACING.xl }} />

          {/* Progress */}
          <View>
            <Slider
              style={{ width: "100%", height: 32 }}
              minimumValue={0}
              maximumValue={durationMs || 1}
              value={isDragging ? dragValue : positionMs}
              minimumTrackTintColor={colors.textHigh}
              maximumTrackTintColor="rgba(255,255,255,0.25)"
              thumbTintColor={colors.textHigh}
              onSlidingStart={(value) => {
                setIsDragging(true);
                setDragValue(value);
              }}
              onValueChange={(value) => {
                if (isDragging) setDragValue(value);
              }}
              onSlidingComplete={async (value) => {
                setIsDragging(false);
                await usePlayerStore.getState().seekTo(value);
              }}
            />
            <View
              style={{
                marginTop: SPACING.xs,
                flexDirection: "row",
                justifyContent: "space-between",
              }}
            >
              <Text variant="caption" color={colors.textMid}>
                {formatMs(displayedPositionMs)}
              </Text>
              <Text variant="caption" color={colors.textMid}>
                {formatMs(durationMs)}
              </Text>
            </View>
          </View>

          <View style={{ height: SPACING["3xl"] }} />

          {/* Controls */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: SPACING["3xl"],
            }}
          >
            <Pressable
              onPress={() =>
                usePlayerStore.getState().seekTo(Math.max(0, positionMs - 15000))
              }
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Skip back 15 seconds"
              style={{
                width: 56,
                height: 56,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="RotateCcw" size="lg" color={colors.textHigh} />
            </Pressable>

            <Pressable
              onPress={() => {
                if (isPlaying) usePlayerStore.getState().pause();
                else usePlayerStore.getState().resume();
              }}
              accessibilityRole="button"
              accessibilityLabel={isPlaying ? "Pause" : "Play"}
              style={{
                width: 72,
                height: 72,
                borderRadius: 36,
                backgroundColor: colors.textHigh,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon
                name={isPlaying ? "Pause" : "Play"}
                size="xl"
                color={coverDarker}
                fill={coverDarker}
              />
            </Pressable>

            <Pressable
              onPress={() =>
                usePlayerStore
                  .getState()
                  .seekTo(Math.min(durationMs, positionMs + 15000))
              }
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Skip forward 15 seconds"
              style={{
                width: 56,
                height: 56,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="RotateCw" size="lg" color={colors.textHigh} />
            </Pressable>
          </View>

          <View style={{ flex: 1 }} />
        </View>
      </View>
    </Modal>
  );
}
