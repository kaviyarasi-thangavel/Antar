import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Audio } from "expo-av";
import * as Haptics from "expo-haptics";

import SafeScreen from "@/components/layout/SafeScreen";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import Spinner from "@/components/ui/Spinner";
import Text from "@/components/ui/Text";
import RephraseModal from "@/components/features/journal/RephraseModal";
import Skeleton from "@/components/ui/Skeleton";
import useTheme from "@/hooks/useTheme";
import { useScrollPadding } from "@/hooks/useScrollPadding";
import { RADIUS, SPACING } from "@/constants/spacing";
import { FONTS } from "@/constants/typography";
import { MOODS, getMoodById, type MoodId } from "@/constants/moods";
import {
  getRandomPrompt,
  type JournalPrompt,
} from "@/lib/utils/journalPrompts";
import { type JournalEntry } from "@/lib/supabase/journal";
import { generateText } from "@/lib/anchor/groq";
import {
  buildJournalSystemPrompt,
  buildJournalUserMessage,
} from "@/lib/anchor/journalPrompt";
import { useAuthStore } from "@/stores/authStore";
import { useConfirmStore } from "@/stores/confirmStore";
import { useIsOffline } from "@/stores/networkStore";
import { useJournalStore } from "@/stores/journalStore";
import { useMoodStore } from "@/stores/moodStore";
import { useToastStore } from "@/stores/toastStore";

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

function formatRelativeTime(isoString: string): string {
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(diffMs / 3600000);
  const days = Math.floor(diffMs / 86400000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;

  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return `${months[date.getMonth()]} ${date.getDate()}`;
}

function formatFullDate(isoString: string): string {
  const date = new Date(isoString);
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  let hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return `${months[date.getMonth()]} ${date.getDate()} · ${hours}:${minutes
    .toString()
    .padStart(2, "0")} ${ampm}`;
}

function previewTitle(content: string): string {
  const oneLine = content.replace(/\s+/g, " ").trim();
  if (oneLine.length <= 30) return oneLine;
  return oneLine.slice(0, 30).trimEnd() + "...";
}

export default function JournalScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const userId = useAuthStore((s) => s.user?.id);
  const isOffline = useIsOffline();
  const bottomPadding = useScrollPadding();

  // Compose state
  const [content, setContent] = useState("");
  const [selectedMoodId, setSelectedMoodId] = useState<MoodId | null>(null);
  const [currentPrompt, setCurrentPrompt] = useState<JournalPrompt>(
    getRandomPrompt(),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showRephrase, setShowRephrase] = useState(false);
  const editorRef = useRef<TextInput>(null);

  // Entries list — owned by the journal store (offline queue + sync live there).
  const entries = useJournalStore((s) => s.entries);
  const isLoadingEntries = useJournalStore((s) => s.isLoading);

  // View modal
  const [viewingEntry, setViewingEntry] = useState<JournalEntry | null>(null);
  const voiceSoundRef = useRef<Audio.Sound | null>(null);
  const [isPlayingVoice, setIsPlayingVoice] = useState(false);

  // ---- handlers ----

  function handleUsePrompt() {
    setContent(currentPrompt.question + "\n\n");
    editorRef.current?.focus();
  }

  function handleNextPrompt() {
    safeHaptic(() => Haptics.selectionAsync());
    setCurrentPrompt(getRandomPrompt(currentPrompt.id));
  }

  async function runGeneration() {
    setIsGenerating(true);
    const systemPrompt = buildJournalSystemPrompt();
    // Mood is optional — buildJournalUserMessage handles a null mood by asking
    // for a general starter from the prompt alone.
    const userMessage = buildJournalUserMessage(
      selectedMoodId,
      currentPrompt.question,
    );
    const { text, error } = await generateText(systemPrompt, userMessage, {
      temperature: 0.85,
      maxTokens: 250,
    });
    setIsGenerating(false);
    if (error || !text) {
      useToastStore.getState().show({
        message: error || "Couldn't generate. Try again.",
        type: "error",
      });
      return;
    }
    setContent(text);
    safeHaptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
    useToastStore.getState().show({
      message: "Starter generated. Edit freely.",
      type: "success",
    });
  }

  function handleOpenRephrase() {
    if (content.trim().length < 10) {
      useToastStore.getState().show({
        message: "Write a few words first, then I can rephrase.",
        type: "info",
      });
      return;
    }
    setShowRephrase(true);
  }

  function handleAcceptRephrased(newText: string) {
    setContent(newText);
    useToastStore.getState().show({
      message: "Rephrased. You can keep editing.",
      type: "success",
    });
  }

  function handleGenerateWithAI() {
    // Mood is optional now — generation works with or without one. Only guard
    // against clobbering an existing draft.
    if (content.trim().length > 0) {
      useConfirmStore.getState().show({
        title: "Replace your draft?",
        message:
          "AI will write a new starter for you. Your current text will be replaced.",
        confirmLabel: "Replace",
        icon: "Sparkles",
        onConfirm: runGeneration,
      });
    } else {
      runGeneration();
    }
  }

  function handleSelectMood(moodId: MoodId) {
    safeHaptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
    // Tapping the active mood clears it (mood is optional). The numbered steps
    // are visual only — mood is never required to save.
    setSelectedMoodId((current) => (current === moodId ? null : moodId));
  }

  async function handleSave() {
    // The only requirement is non-empty text. Mood is optional — a mood-less
    // entry saves fine (mood_id column is nullable).
    if (!userId || content.trim().length < 1) return;

    setIsSaving(true);

    // Offline → queued + shown optimistically (never lost). Online → written
    // through to Supabase. The store owns both paths and the optimistic prepend.
    const { error } = await useJournalStore
      .getState()
      .addEntry(content.trim(), selectedMoodId, isOffline);

    setIsSaving(false);

    // Only a genuine online write failure lands here — the offline path always
    // succeeds (it enqueues). Keep the draft so the user can retry.
    if (error) {
      console.warn("[journal] save failed", error);
      useToastStore.getState().show({
        message: "Couldn't save. Please try again.",
        type: "error",
      });
      return;
    }

    safeHaptic(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    );

    setContent("");
    setSelectedMoodId(null);
    setCurrentPrompt(getRandomPrompt());
    useToastStore.getState().show({
      message: isOffline
        ? "Saved. It'll sync when you're back online."
        : "Reflection saved.",
      type: "success",
    });
  }

  function handleDeleteEntry(entry: JournalEntry) {
    useConfirmStore.getState().show({
      title: "Delete this entry?",
      message: "This can't be undone.",
      confirmLabel: "Delete",
      danger: true,
      icon: "Trash2",
      onConfirm: async () => {
        // The store routes pending (queued) entries to a queue-removal and
        // synced entries to a server delete — so a deleted offline entry never
        // reappears on the next sync.
        const { error } = await useJournalStore
          .getState()
          .deleteEntry(entry.id);
        if (error) {
          console.warn("[journal] delete failed", error);
          useToastStore.getState().show({
            message: "Couldn't delete. Please try again.",
            type: "error",
          });
          return;
        }
        if (viewingEntry?.id === entry.id) setViewingEntry(null);
        useToastStore.getState().show({
          message: "Entry deleted.",
          type: "info",
        });
      },
    });
  }

  // ---- voice playback inside view modal ----

  const stopVoicePlayback = useCallback(async () => {
    if (voiceSoundRef.current) {
      try {
        await voiceSoundRef.current.unloadAsync();
      } catch {
        // ignore
      }
      voiceSoundRef.current = null;
    }
    setIsPlayingVoice(false);
  }, []);

  async function handleToggleVoicePlayback() {
    if (!viewingEntry?.voice_memo_url) return;
    if (isPlayingVoice) {
      await stopVoicePlayback();
      return;
    }
    try {
      const { sound } = await Audio.Sound.createAsync(
        { uri: viewingEntry.voice_memo_url },
        { shouldPlay: true },
        (status) => {
          if (status.isLoaded && status.didJustFinish) {
            stopVoicePlayback();
          }
        },
      );
      voiceSoundRef.current = sound;
      setIsPlayingVoice(true);
    } catch (error) {
      console.warn("[journal] voice playback failed", error);
      useToastStore.getState().show({
        message: "Couldn't play voice memo. Please try again.",
        type: "error",
      });
    }
  }

  // ---- effects ----

  // Consume a one-time mood carried from the home "Journal" action. Cleared on
  // read (consume-once), so a carried mood pre-fills only this visit and never
  // a later/direct journal open. Focus-scoped because the tab stays mounted.
  useFocusEffect(
    useCallback(() => {
      const carried = useMoodStore.getState().consumePendingJournalMood();
      if (carried) setSelectedMoodId(carried);
    }, []),
  );

  useEffect(() => {
    if (!userId) return;
    void useJournalStore.getState().fetchEntries();
  }, [userId]);

  // Cleanup on unmount: stop any active voice-memo playback (view modal).
  useEffect(() => {
    return () => {
      if (voiceSoundRef.current) {
        voiceSoundRef.current.unloadAsync().catch(() => {});
      }
    };
  }, []);

  // Unload voice sound when the view modal closes.
  useEffect(() => {
    if (viewingEntry === null) {
      stopVoicePlayback();
    }
  }, [viewingEntry, stopVoicePlayback]);

  // ---- render ----

  const canSave = content.trim().length >= 1 && !isSaving;

  return (
    <SafeScreen
      edges={["top"]}
      scrollable
      keyboardAvoiding
      contentContainerStyle={{ paddingBottom: bottomPadding }}
    >
      {/* Header */}
      <View
        style={{
          paddingHorizontal: SPACING["2xl"],
          paddingTop: SPACING.md,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View style={{ width: 36, height: 36 }} />
        <Text variant="h1" color={colors.textHigh}>
          Journal
        </Text>
        {/* Spacer keeps the title centered (favorites heart removed). */}
        <View style={{ width: 36, height: 36 }} />
      </View>

      <View style={{ height: SPACING.xl }} />

      {/* One compact card — heading → pills → divider → prompt → chips → editor */}
      <View style={{ paddingHorizontal: SPACING["2xl"] }}>
        <Card tier={2}>
          {/* Single heading — all explainer chrome removed for compactness. */}
          <Text variant="bodyEmphasis" color={colors.textHigh}>
            How are you feeling?
          </Text>

          {/* Mood pills — 3 per row, two rows. Mood stays OPTIONAL. */}
          <View style={{ marginTop: SPACING.md, gap: SPACING.sm }}>
            {[MOODS.slice(0, 3), MOODS.slice(3, 6)].map((row, rowIdx) => (
              <View
                key={rowIdx}
                style={{ flexDirection: "row", gap: SPACING.sm }}
              >
                {row.map((mood) => {
                  const isActive = selectedMoodId === mood.id;
                  const moodColor = colors[mood.colorKey];
                  return (
                    <Pressable
                      key={mood.id}
                      onPress={() => handleSelectMood(mood.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Mood: ${mood.label}`}
                      accessibilityState={{ selected: isActive }}
                      style={{
                        flex: 1,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: SPACING.xs,
                        paddingHorizontal: SPACING.sm,
                        paddingVertical: SPACING.sm,
                        borderRadius: RADIUS.full,
                        backgroundColor: isActive
                          ? hexToRgba(moodColor, 0.18)
                          : "transparent",
                        // Neutral border on every pill (shape only). Selection
                        // is shown by the tint — fill + icon/text color — never
                        // a colored ring (red moods read as an error otherwise).
                        borderWidth: 1,
                        borderColor: colors.borderSubtle,
                      }}
                    >
                      <Icon
                        name={mood.iconName}
                        size="xs"
                        color={isActive ? moodColor : colors.textMid}
                      />
                      <Text
                        variant="bodySm"
                        color={isActive ? colors.textHigh : colors.textMid}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.85}
                      >
                        {mood.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>

          {/* Subtle divider between mood and the prompt */}
          <View
            style={{
              height: 1,
              backgroundColor: colors.borderSubtle,
              marginVertical: SPACING.lg,
            }}
          />

          {/* Italic prompt in a quote style */}
          <View
            style={{
              marginTop: SPACING.md,
              paddingLeft: SPACING.md,
              borderLeftWidth: 2,
              borderLeftColor: hexToRgba(colors.accentPrimary, 0.5),
            }}
          >
            <Text
              variant="bodyLg"
              color={colors.textHigh}
              style={{ fontStyle: "italic" }}
            >
              “{currentPrompt.question}”
            </Text>
          </View>

          {/* Chips — row 1: two equal halves; row 2: full-width Generate. */}
          <View style={{ marginTop: SPACING.md, gap: SPACING.sm }}>
            {/* Row 1 — Use this prompt + Next question, 50/50 */}
            <View style={{ flexDirection: "row", gap: SPACING.sm }}>
              <Pressable
                onPress={handleUsePrompt}
                accessibilityRole="button"
                accessibilityLabel="Use this prompt"
                style={{
                  flex: 1,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: SPACING.xs,
                  paddingHorizontal: SPACING.sm,
                  paddingVertical: SPACING.sm,
                  borderRadius: RADIUS.full,
                  backgroundColor: hexToRgba(colors.accentPrimary, 0.1),
                }}
              >
                <Icon name="PenLine" size="xs" color={colors.accentPrimary} />
                <Text
                  variant="bodySm"
                  color={colors.accentPrimary}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.9}
                  style={{ fontFamily: FONTS.bodySemibold }}
                >
                  Use this prompt
                </Text>
              </Pressable>

              <Pressable
                onPress={handleNextPrompt}
                accessibilityRole="button"
                accessibilityLabel="Show next prompt"
                style={{
                  flex: 1,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: SPACING.xs,
                  paddingHorizontal: SPACING.sm,
                  paddingVertical: SPACING.sm,
                  borderRadius: RADIUS.full,
                  backgroundColor: colors.bgSurface2,
                  borderWidth: 1,
                  borderColor: colors.borderSubtle,
                }}
              >
                <Icon name="RefreshCw" size="xs" color={colors.textMid} />
                <Text
                  variant="bodySm"
                  color={colors.textMid}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.9}
                  style={{ fontFamily: FONTS.bodySemibold }}
                >
                  Next question
                </Text>
              </Pressable>
            </View>

            {/* Row 2 — Generate with AI, full-width. Always shown; mood optional. */}
            <Pressable
              onPress={handleGenerateWithAI}
              disabled={isGenerating}
              accessibilityRole="button"
              accessibilityLabel={
                isGenerating
                  ? "Generating starter"
                  : "Generate journal starter with AI"
              }
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: SPACING.xs,
                paddingHorizontal: SPACING.md,
                paddingVertical: SPACING.sm,
                borderRadius: RADIUS.full,
                backgroundColor: hexToRgba(colors.accentWarm, 0.1),
                opacity: isGenerating ? 0.6 : 1,
              }}
            >
              {isGenerating ? (
                <Spinner size="xs" color={colors.accentWarm} />
              ) : (
                <Icon name="Sparkles" size="xs" color={colors.accentWarm} />
              )}
              <Text
                variant="bodySm"
                color={colors.accentWarm}
                numberOfLines={1}
                style={{ fontFamily: FONTS.bodySemibold }}
              >
                {isGenerating ? "Generating..." : "Generate with AI"}
              </Text>
            </Pressable>
          </View>
          {/* Editor field */}
          <View
            style={{
              marginTop: SPACING.lg,
              backgroundColor: colors.bgSurface2,
              borderRadius: RADIUS.lg,
              borderWidth: 1,
              borderColor: colors.borderSubtle,
              overflow: "hidden",
            }}
          >
            <TextInput
              ref={editorRef}
              value={content}
              onChangeText={setContent}
              placeholder="Close your eyes for an instant, exhale slowly, and let your fingers capture whatever thoughts emerge..."
              placeholderTextColor={colors.textLow}
              multiline
              textAlignVertical="top"
              style={{
                paddingHorizontal: SPACING.md,
                paddingVertical: SPACING.sm,
                minHeight: 140,
                maxHeight: 240,
                color: colors.textHigh,
                fontFamily: FONTS.body,
                fontSize: 15,
                lineHeight: 22,
              }}
            />
          </View>

          {/* Privacy affordance + rephrase */}
          <View
            style={{
              marginTop: SPACING.sm,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Text
              variant="caption"
              color={colors.textLow}
              numberOfLines={1}
              style={{ fontStyle: "italic", flex: 1, paddingRight: SPACING.sm }}
            >
              Your journal stays private.
            </Text>
            <Pressable
              onPress={handleOpenRephrase}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Rephrase this entry"
            >
              <Icon name="Wand2" size="sm" color={colors.textMid} />
            </Pressable>
          </View>
        </Card>
      </View>

      <View style={{ height: SPACING.xl }} />

      {/* Save button */}
      <View style={{ paddingHorizontal: SPACING["2xl"] }}>
        <Button
          variant="primary"
          size="md"
          label="Save Journal Entry"
          onPress={handleSave}
          loading={isSaving}
          disabled={!canSave}
          fullWidth
          leadingIcon={<Icon name="Check" size="sm" color={colors.bgBase} />}
        />
      </View>

      <View style={{ height: SPACING["3xl"] }} />

      {/* Reflections log */}
      <View style={{ paddingHorizontal: SPACING["2xl"] }}>
        <Text
          variant="label"
          uppercase
          color={colors.textLow}
          style={{ letterSpacing: 1 }}
        >
          Reflections log ({entries.length})
        </Text>

        <View style={{ height: SPACING.md }} />

        {isLoadingEntries ? (
          <View style={{ gap: SPACING.sm }}>
            <Skeleton height={72} radius={RADIUS.xl} />
            <Skeleton height={72} radius={RADIUS.xl} />
            <Skeleton height={72} radius={RADIUS.xl} />
          </View>
        ) : entries.length === 0 ? (
          <View
            style={{
              paddingVertical: SPACING.xl,
              alignItems: "center",
            }}
          >
            <View style={{ opacity: 0.6 }}>
              <Icon name="BookOpen" size="xl" color={colors.textLow} />
            </View>
            <View style={{ height: SPACING.sm }} />
            <Text variant="bodySm" color={colors.textMid} align="center">
              Your reflections will appear here.
            </Text>
          </View>
        ) : (
          <View style={{ gap: SPACING.sm }}>
            {entries.map((entry) => {
              const moodConfig = getMoodById(entry.mood_id);
              const moodColor = moodConfig
                ? colors[moodConfig.colorKey]
                : undefined;
              return (
                <Pressable
                  key={entry.id}
                  onPress={() => setViewingEntry(entry)}
                  accessibilityRole="button"
                  accessibilityLabel="Open entry"
                  style={{
                    backgroundColor: colors.bgSurface1,
                    borderRadius: RADIUS.xl,
                    borderWidth: 1,
                    borderColor: colors.borderSubtle,
                    padding: SPACING.md,
                    flexDirection: "row",
                    alignItems: "flex-start",
                    gap: SPACING.md,
                  }}
                >
                  {entry.image_url ? (
                    <Image
                      source={{ uri: entry.image_url }}
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: RADIUS.md,
                        backgroundColor: colors.bgSurface2,
                      }}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: RADIUS.md,
                        backgroundColor:
                          moodColor && moodConfig
                            ? hexToRgba(moodColor, 0.2)
                            : colors.bgSurface2,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon
                        name={moodConfig?.iconName ?? "BookOpen"}
                        size="md"
                        color={moodColor ?? colors.textMid}
                      />
                    </View>
                  )}

                  <View style={{ flex: 1 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: SPACING.sm,
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          variant="bodyEmphasis"
                          color={colors.textHigh}
                          numberOfLines={1}
                        >
                          {previewTitle(entry.content)}
                        </Text>
                        <View style={{ height: SPACING.xs }} />
                        <Text
                          variant="bodySm"
                          color={colors.textMid}
                          numberOfLines={2}
                        >
                          {entry.content}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => handleDeleteEntry(entry)}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel="Delete entry"
                      >
                        <Icon name="Trash2" size="sm" color={colors.textLow} />
                      </Pressable>
                    </View>
                    <View style={{ height: SPACING.sm }} />
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: SPACING.sm,
                      }}
                    >
                      <Text variant="caption" color={colors.textLow}>
                        {formatRelativeTime(entry.created_at)}
                      </Text>
                      {moodConfig ? (
                        <Text variant="caption" color={colors.textMid}>
                          · {moodConfig.label}
                        </Text>
                      ) : null}
                      {entry.image_url ? (
                        <Icon name="Image" size="xs" color={colors.textLow} />
                      ) : null}
                      {entry.voice_memo_url ? (
                        <Icon name="Mic" size="xs" color={colors.textLow} />
                      ) : null}
                    </View>
                    {entry.pending ? (
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: SPACING.xs,
                          marginTop: 4,
                        }}
                      >
                        <Icon
                          name="RefreshCw"
                          size="xs"
                          color={colors.textLow}
                        />
                        <Text variant="caption" color={colors.textLow}>
                          Saving when back online
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      {/* View entry modal */}
      <Modal
        animationType="slide"
        transparent
        visible={viewingEntry !== null}
        onRequestClose={() => setViewingEntry(null)}
      >
        <Pressable
          onPress={() => setViewingEntry(null)}
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.6)",
            justifyContent: "flex-end",
          }}
        >
          {viewingEntry ? (
            <Pressable
              onPress={() => {}}
              style={{
                backgroundColor: colors.bgSurface1,
                borderTopLeftRadius: RADIUS["3xl"],
                borderTopRightRadius: RADIUS["3xl"],
                maxHeight: "80%",
                paddingTop: SPACING.md,
                paddingBottom: SPACING["2xl"] + insets.bottom,
              }}
            >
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
              <View
                style={{
                  paddingHorizontal: SPACING["2xl"],
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Text
                  variant="micro"
                  uppercase
                  color={colors.textLow}
                  style={{ letterSpacing: 1 }}
                >
                  {formatFullDate(viewingEntry.created_at)}
                </Text>
                <Pressable
                  onPress={() => setViewingEntry(null)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: colors.bgSurface2,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon name="X" size="sm" color={colors.textMid} />
                </Pressable>
              </View>

              <ScrollView
                contentContainerStyle={{
                  paddingHorizontal: SPACING["2xl"],
                  paddingTop: SPACING.md,
                }}
              >
                {viewingEntry.image_url ? (
                  <>
                    <Image
                      source={{ uri: viewingEntry.image_url }}
                      style={{
                        width: "100%",
                        height: 240,
                        borderRadius: RADIUS.lg,
                        backgroundColor: colors.bgSurface2,
                      }}
                      resizeMode="cover"
                    />
                    <View style={{ height: SPACING.md }} />
                  </>
                ) : null}

                <Text
                  variant="bodyLg"
                  color={colors.textHigh}
                  style={{ lineHeight: 24 }}
                >
                  {viewingEntry.content}
                </Text>

                {viewingEntry.voice_memo_url ? (
                  <>
                    <View style={{ height: SPACING.md }} />
                    <Pressable
                      onPress={handleToggleVoicePlayback}
                      accessibilityRole="button"
                      accessibilityLabel={
                        isPlayingVoice ? "Pause voice memo" : "Play voice memo"
                      }
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: SPACING.sm,
                        paddingHorizontal: SPACING.md,
                        paddingVertical: SPACING.sm,
                        backgroundColor: hexToRgba(colors.accentPrimary, 0.12),
                        borderRadius: RADIUS.full,
                        alignSelf: "flex-start",
                      }}
                    >
                      <Icon
                        name={isPlayingVoice ? "Pause" : "Play"}
                        size="sm"
                        color={colors.accentPrimary}
                        fill={colors.accentPrimary}
                      />
                      <Text variant="bodySm" color={colors.textHigh}>
                        Voice memo
                      </Text>
                    </Pressable>
                  </>
                ) : null}

                {(() => {
                  const cfg = getMoodById(viewingEntry.mood_id);
                  if (!cfg) return null;
                  const moodColor = colors[cfg.colorKey];
                  return (
                    <>
                      <View style={{ height: SPACING.xl }} />
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: SPACING.sm,
                        }}
                      >
                        <Icon name={cfg.iconName} size="sm" color={moodColor} />
                        <Text variant="bodySm" color={colors.textMid}>
                          Mood: {cfg.label}
                        </Text>
                      </View>
                    </>
                  );
                })()}

                <View style={{ height: SPACING.lg }} />
                <Pressable
                  onPress={() => handleDeleteEntry(viewingEntry)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Delete entry"
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: SPACING.sm,
                    paddingVertical: SPACING.md,
                    borderRadius: RADIUS.lg,
                    borderWidth: 1,
                    borderColor: hexToRgba(colors.danger, 0.4),
                  }}
                >
                  <Icon name="Trash2" size="sm" color={colors.danger} />
                  <Text variant="bodyEmphasis" color={colors.danger}>
                    Delete entry
                  </Text>
                </Pressable>
              </ScrollView>
            </Pressable>
          ) : null}
        </Pressable>
      </Modal>

      <RephraseModal
        visible={showRephrase}
        originalText={content}
        moodId={selectedMoodId}
        onClose={() => setShowRephrase(false)}
        onAcceptRephrased={handleAcceptRephrased}
      />
    </SafeScreen>
  );
}
