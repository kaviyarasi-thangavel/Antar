import { useState } from "react";
import { Modal, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Spinner from "@/components/ui/Spinner";
import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { RADIUS, SPACING } from "@/constants/spacing";
import { generateText } from "@/lib/anchor/groq";
import {
  buildRephraseSystemPrompt,
  buildRephraseUserMessage,
} from "@/lib/anchor/rephrasePrompt";
import { useToastStore } from "@/stores/toastStore";
import type { MoodId } from "@/constants/moods";

interface RephraseModalProps {
  visible: boolean;
  originalText: string;
  moodId: MoodId | null;
  onClose: () => void;
  onAcceptRephrased: (text: string) => void;
}

function safeHaptic(impact: () => Promise<unknown>): void {
  if (Platform.OS === "web") return;
  impact().catch(() => {});
}

export default function RephraseModal({
  visible,
  originalText,
  moodId,
  onClose,
  onAcceptRephrased,
}: RephraseModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const [polishedText, setPolishedText] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  async function handlePolish() {
    safeHaptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
    setIsGenerating(true);
    setPolishedText(null);

    const systemPrompt = buildRephraseSystemPrompt();
    const userMessage = buildRephraseUserMessage(originalText, moodId);

    const { text, error } = await generateText(systemPrompt, userMessage, {
      temperature: 0.7,
      maxTokens: Math.min(500, originalText.length * 2),
    });

    setIsGenerating(false);

    if (error || !text) {
      useToastStore.getState().show({
        message: error || "Couldn't polish. Try again.",
        type: "error",
      });
      return;
    }
    setPolishedText(text);
  }

  function handleUse() {
    if (!polishedText) return;
    safeHaptic(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    );
    onAcceptRephrased(polishedText);
    resetAndClose();
  }

  function resetAndClose() {
    setPolishedText(null);
    setIsGenerating(false);
    onClose();
  }

  return (
    <Modal
      animationType="slide"
      transparent
      visible={visible}
      onRequestClose={resetAndClose}
    >
      <Pressable
        onPress={resetAndClose}
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.6)",
          justifyContent: "flex-end",
        }}
      >
        <Pressable
          onPress={() => {}}
          style={{
            backgroundColor: colors.bgSurface1,
            borderTopLeftRadius: RADIUS["3xl"],
            borderTopRightRadius: RADIUS["3xl"],
            paddingHorizontal: SPACING["2xl"],
            paddingTop: SPACING.md,
            paddingBottom: SPACING["2xl"] + insets.bottom,
            maxHeight: "88%",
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
              marginBottom: SPACING.md,
            }}
          />

          {/* Header */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: SPACING.lg,
            }}
          >
            <Text variant="h2" color={colors.textHigh}>
              Polish
            </Text>
            <Pressable
              onPress={resetAndClose}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Close polish"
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

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Original */}
            <Text
              variant="micro"
              uppercase
              color={colors.textLow}
              style={{ letterSpacing: 1, marginBottom: SPACING.xs }}
            >
              Your original
            </Text>
            <View
              style={{
                backgroundColor: colors.bgSurface2,
                borderRadius: RADIUS.lg,
                padding: SPACING.md,
                marginBottom: SPACING.lg,
                borderWidth: 1,
                borderColor: colors.borderSubtle,
              }}
            >
              <Text
                variant="bodySm"
                color={colors.textHigh}
                style={{ lineHeight: 22 }}
              >
                {originalText}
              </Text>
            </View>

            {/* Polished result */}
            {polishedText ? (
              <>
                <Text
                  variant="micro"
                  uppercase
                  color={colors.accentPrimary}
                  style={{ letterSpacing: 1, marginBottom: SPACING.xs }}
                >
                  Polished
                </Text>
                <View
                  style={{
                    backgroundColor: colors.bgSurface2,
                    borderRadius: RADIUS.lg,
                    padding: SPACING.md,
                    marginBottom: SPACING.lg,
                    borderWidth: 1,
                    borderColor: colors.accentPrimary,
                  }}
                >
                  <Text
                    variant="bodySm"
                    color={colors.textHigh}
                    style={{ lineHeight: 22 }}
                  >
                    {polishedText}
                  </Text>
                </View>
              </>
            ) : null}
          </ScrollView>

          {/* Actions */}
          <View style={{ marginTop: SPACING.md, gap: SPACING.sm }}>
            {!polishedText ? (
              <Button
                variant="primary"
                size="md"
                label={isGenerating ? "Polishing..." : "Polish this writing"}
                onPress={handlePolish}
                loading={isGenerating}
                disabled={isGenerating}
                fullWidth
                leadingIcon={
                  isGenerating ? (
                    <Spinner size="sm" color={colors.bgBase} />
                  ) : (
                    <Icon name="Wand2" size="sm" color={colors.bgBase} />
                  )
                }
              />
            ) : (
              <>
                <Button
                  variant="primary"
                  size="md"
                  label="Use this version"
                  onPress={handleUse}
                  fullWidth
                  leadingIcon={
                    <Icon name="Check" size="sm" color={colors.bgBase} />
                  }
                />
                <Pressable
                  onPress={handlePolish}
                  disabled={isGenerating}
                  accessibilityRole="button"
                  accessibilityLabel="Try again"
                  style={{
                    alignItems: "center",
                    paddingVertical: SPACING.sm,
                  }}
                >
                  <Text variant="bodySm" color={colors.textMid}>
                    {isGenerating ? "Polishing..." : "Try again"}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={resetAndClose}
                  accessibilityRole="button"
                  accessibilityLabel="Keep my original"
                  style={{
                    alignItems: "center",
                    paddingVertical: SPACING.xs,
                  }}
                >
                  <Text variant="bodySm" color={colors.textLow}>
                    Keep my original
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
