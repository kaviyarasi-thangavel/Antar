import { useEffect, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { useIsOffline } from "@/stores/networkStore";
import { MOODS, type MoodId } from "@/constants/moods";
import { MOOD_COPY } from "@/lib/recommendations/moodCopy";
import { getCopingActions } from "@/lib/recommendations/copingActions";
import { RADIUS, SPACING } from "@/constants/spacing";
import { FONTS } from "@/constants/typography";
import { useMoodStore } from "@/stores/moodStore";
import { useToastStore } from "@/stores/toastStore";

interface Props {
  moodId: MoodId | null;
  onClose: () => void;
  onSaved?: (moodId: MoodId) => void;
}

function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  if (h.length !== 6) return hex;
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function safeHaptic(impact: () => Promise<unknown>): void {
  if (Platform.OS === "web") return;
  impact().catch(() => {});
}

export default function MoodSheet({ moodId, onClose, onSaved }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const isOffline = useIsOffline();

  const [note, setNote] = useState("");
  const [completedActions, setCompletedActions] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Reset compose state whenever the selected mood changes or the sheet closes.
  useEffect(() => {
    setNote("");
    setCompletedActions([]);
  }, [moodId]);

  const moodConfig = moodId ? MOODS.find((m) => m.id === moodId) : null;
  const moodCopy = moodId ? MOOD_COPY[moodId] : null;
  const moodColor = moodConfig ? colors[moodConfig.colorKey] : undefined;
  const actions = moodId ? getCopingActions(moodId) : [];

  function toggleAction(actionId: string) {
    safeHaptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
    setCompletedActions((prev) =>
      prev.includes(actionId)
        ? prev.filter((id) => id !== actionId)
        : [...prev, actionId],
    );
  }

  const handleSave = async () => {
    if (!moodId || isSaving) return;
    setIsSaving(true);
    const { error } = await useMoodStore
      .getState()
      .addLog(moodId, note.trim() || null, completedActions, isOffline);
    setIsSaving(false);
    if (error) {
      console.warn("[mood-sheet] save failed", error);
      useToastStore.getState().show({
        message: "Couldn't save. Please try again.",
        type: "error",
      });
      return;
    }
    safeHaptic(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    );
    setNote("");
    setCompletedActions([]);
    onSaved?.(moodId);
    onClose();
    useToastStore.getState().show({
      message: "Check-in saved.",
      type: "success",
    });
  };

  const handleSaveWithoutExtras = async () => {
    if (!moodId || isSaving) return;
    setIsSaving(true);
    const { error } = await useMoodStore
      .getState()
      .addLog(moodId, null, [], isOffline);
    setIsSaving(false);
    if (error) {
      console.warn("[mood-sheet] save failed", error);
      useToastStore.getState().show({
        message: "Couldn't save. Please try again.",
        type: "error",
      });
      return;
    }
    safeHaptic(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    );
    setNote("");
    setCompletedActions([]);
    onSaved?.(moodId);
    onClose();
    useToastStore.getState().show({
      message: "Mood logged.",
      type: "success",
    });
  };

  return (
    <Modal
      animationType="slide"
      transparent
      visible={moodId !== null}
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.6)",
          justifyContent: "flex-end",
        }}
      >
        {moodId && moodConfig && moodCopy && moodColor ? (
          <Pressable
            onPress={() => {}}
            style={{
              backgroundColor: colors.bgSurface1,
              borderTopLeftRadius: RADIUS["3xl"],
              borderTopRightRadius: RADIUS["3xl"],
              paddingTop: SPACING.md,
              paddingBottom: SPACING["2xl"] + insets.bottom,
              maxHeight: "85%",
              flexDirection: "column",
            }}
          >
            {/* Drag indicator */}
            <View
              style={{
                width: 36,
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.borderDefault,
                alignSelf: "center",
              }}
            />

            {/* Header row — pinned outside scroll */}
            <View
              style={{
                paddingHorizontal: SPACING["2xl"],
                marginTop: SPACING.md,
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: SPACING.sm,
                }}
              >
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: moodColor,
                  }}
                />
                <Text variant="micro" uppercase color={colors.textLow}>
                  Feeling {moodConfig.label}
                </Text>
              </View>

              <Pressable
                onPress={onClose}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Close mood sheet"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: colors.bgSurface2,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon name="X" size="md" color={colors.textMid} />
              </Pressable>
            </View>

            {/* Scrollable middle */}
            <ScrollView
              showsVerticalScrollIndicator={false}
              style={{ flexShrink: 1 }}
              contentContainerStyle={{
                paddingHorizontal: SPACING["2xl"],
                paddingBottom: SPACING.md,
              }}
            >
              {/* Headline only — subheading removed */}
              <View style={{ marginTop: SPACING.sm }}>
                <Text variant="h1" color={colors.textHigh}>
                  {moodCopy.headline}
                </Text>
              </View>

              {/* Suggested actions checklist (caption removed) */}
              {actions.length > 0 ? (
                <View style={{ marginTop: SPACING.lg }}>
                  <Text
                    variant="label"
                    uppercase
                    color={colors.textLow}
                    style={{ letterSpacing: 1 }}
                  >
                    Things that might help
                  </Text>
                  <View style={{ marginTop: SPACING.md }}>
                    {actions.map((action) => {
                      const checked = completedActions.includes(action.id);
                      return (
                        <Pressable
                          key={action.id}
                          onPress={() => toggleAction(action.id)}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked }}
                          accessibilityLabel={action.label}
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: SPACING.md,
                            paddingVertical: SPACING.sm,
                          }}
                        >
                          <View
                            style={{
                              width: 24,
                              height: 24,
                              borderRadius: 6,
                              borderWidth: 2,
                              borderColor: checked
                                ? colors.accentPrimary
                                : colors.borderDefault,
                              backgroundColor: checked
                                ? colors.accentPrimary
                                : "transparent",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            {checked ? (
                              <Icon
                                name="Check"
                                size="xs"
                                color={colors.bgBase}
                              />
                            ) : null}
                          </View>
                          <Text
                            variant="bodySm"
                            color={checked ? colors.textMid : colors.textHigh}
                            style={{
                              flex: 1,
                              textDecorationLine: checked
                                ? "line-through"
                                : "none",
                            }}
                          >
                            {action.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              {/* Dashboard pointer */}
              <View style={{ marginTop: SPACING.lg }}>
                <Pressable
                  onPress={onClose}
                  accessibilityRole="button"
                  accessibilityLabel="Sounds and videos for this mood — go to dashboard"
                  style={{
                    backgroundColor: colors.bgSurface1,
                    borderRadius: RADIUS.xl,
                    borderWidth: 1,
                    borderColor: colors.borderSubtle,
                    padding: SPACING.md,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: SPACING.md,
                  }}
                >
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: hexToRgba(colors.accentPrimary, 0.15),
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon
                      name="Music"
                      size="sm"
                      color={colors.accentPrimary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text variant="bodyEmphasis" color={colors.textHigh}>
                      Sounds & videos for this mood
                    </Text>
                    <Text
                      variant="caption"
                      color={colors.textMid}
                      style={{ marginTop: 2 }}
                    >
                      Tap to find them on your home screen
                    </Text>
                  </View>
                  <Icon
                    name="ChevronRight"
                    size="sm"
                    color={colors.textLow}
                  />
                </Pressable>
              </View>

              {/* Note input — label removed, placeholder carries the prompt */}
              <View style={{ marginTop: SPACING.lg }}>
                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder="Want to note why? What's behind this feeling…"
                  placeholderTextColor={colors.textLow}
                  multiline
                  textAlignVertical="top"
                  maxLength={280}
                  style={{
                    backgroundColor: colors.bgSurface2,
                    borderRadius: RADIUS.lg,
                    paddingHorizontal: SPACING.md,
                    paddingVertical: SPACING.sm,
                    minHeight: 48,
                    maxHeight: 96,
                    color: colors.textHigh,
                    fontFamily: FONTS.body,
                    fontSize: 14,
                    lineHeight: 20,
                  }}
                />
              </View>
            </ScrollView>

            {/* Pinned footer — Save + skip */}
            <View
              style={{
                paddingHorizontal: SPACING["2xl"],
                paddingTop: SPACING.md,
              }}
            >
              <Button
                variant="primary"
                size="md"
                label="Save check-in"
                onPress={() => {
                  handleSave();
                }}
                loading={isSaving}
                disabled={isSaving}
                fullWidth
              />
              <Pressable
                onPress={() => {
                  handleSaveWithoutExtras();
                }}
                hitSlop={12}
                disabled={isSaving}
                accessibilityRole="button"
                accessibilityLabel="Just log the mood"
                style={{
                  marginTop: SPACING.sm,
                  alignItems: "center",
                  opacity: isSaving ? 0.5 : 1,
                }}
              >
                <Text variant="bodySm" color={colors.textMid} align="center">
                  Just log the mood, skip the rest
                </Text>
              </Pressable>
            </View>
          </Pressable>
        ) : null}
      </Pressable>
    </Modal>
  );
}
