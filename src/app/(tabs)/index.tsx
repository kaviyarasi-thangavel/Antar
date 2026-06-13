import { useEffect, useMemo, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";

import SafeScreen from "@/components/layout/SafeScreen";
import Card from "@/components/ui/Card";
import CheckNetwork from "@/components/ui/CheckNetwork";
import Icon from "@/components/ui/Icon";
import AnimatedPressable from "@/components/ui/Pressable";
import Text from "@/components/ui/Text";
import MoodTile from "@/components/features/mood/MoodTile";
import MoodSheet from "@/components/features/mood/MoodSheet";
import MoodBurst from "@/components/features/mood/MoodBurst";
import AudioRow from "@/components/features/media/AudioRow";
import MediaCard from "@/components/features/media/MediaCard";
import HomeSkeleton from "@/components/skeletons/HomeSkeleton";

import useTheme from "@/hooks/useTheme";
import { useIsOffline } from "@/stores/networkStore";
import { useScrollPadding } from "@/hooks/useScrollPadding";
import { FONTS } from "@/constants/typography";
import { RADIUS, SPACING } from "@/constants/spacing";
import { MOODS, MOOD_FRESHNESS_MS, getMoodById, type MoodId } from "@/constants/moods";
import { useAuthStore } from "@/stores/authStore";
import { useMoodStore } from "@/stores/moodStore";
import { getTimeGreeting } from "@/lib/utils/greeting";
import { getTodayReflection } from "@/lib/utils/reflection";
import {
  getAudioTrackForMood,
  getValidVideoRecommendations,
} from "@/lib/recommendations/content";
import { getCopingActions } from "@/lib/recommendations/copingActions";
import type { MoodLog } from "@/lib/supabase/moods";

const MOOD_SECTION_TITLES: Record<MoodId, string> = {
  calm: "Stay in the calm",
  stressed: "Ease the pressure",
  anxious: "Find your ground",
  happy: "Hold onto this",
  angry: "Cool it down",
  tired: "Rest & recharge",
};

function softAccent(hex: string, alpha = 0.15): string {
  const h = hex.replace("#", "");
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function formatLogTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  let h = d.getHours();
  const m = d.getMinutes();
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  const time = `${h}:${m.toString().padStart(2, "0")} ${ampm}`;
  if (isToday) return `Today at ${time}`;
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return `${months[d.getMonth()]} ${d.getDate()} at ${time}`;
}

function formatTime(isoString: string): string {
  const d = new Date(isoString);
  let hours = d.getHours();
  const minutes = d.getMinutes();
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  if (hours === 0) hours = 12;
  const mm = minutes.toString().padStart(2, "0");
  return `${hours}:${mm} ${ampm}`;
}

export default function HomeScreen() {
  const { colors, resolvedTheme, setMode } = useTheme();
  const insets = useSafeAreaInsets();
  const isOffline = useIsOffline();
  const reflection = useMemo(() => getTodayReflection(), []);
  const greeting = useMemo(() => getTimeGreeting(), []);
  const bottomPadding = useScrollPadding();

  const profile = useAuthStore((s) => s.profile);
  const displayName = profile?.display_name?.trim() || "friend";

  const [activeMoodSheet, setActiveMoodSheet] = useState<MoodId | null>(null);
  const [viewingLog, setViewingLog] = useState<MoodLog | null>(null);

  const todayLogs = useMoodStore((s) => s.todayLogs);
  const isLoadingMoods = useMoodStore((s) => s.isLoading);
  const dominantMood = useMoodStore((s) => s.getDominantMood());
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  useEffect(() => {
    if (!isLoadingMoods) setHasLoadedOnce(true);
  }, [isLoadingMoods]);
  const showSkeleton = !hasLoadedOnce && isLoadingMoods;

  useEffect(() => {
    useMoodStore.getState().fetchTodayLogs();
  }, []);

  const latestLog = todayLogs[0];

  // Force one re-render exactly when the latest check-in crosses the freshness
  // window, so the highlight clears on its own (no polling). Data is untouched.
  const [, setStaleTick] = useState(0);
  useEffect(() => {
    if (!latestLog) return;
    const loggedAt = new Date(latestLog.created_at).getTime();
    const remaining = loggedAt + MOOD_FRESHNESS_MS - Date.now();
    if (remaining <= 0) return;
    const timer = setTimeout(() => setStaleTick((n) => n + 1), remaining + 50);
    return () => clearTimeout(timer);
  }, [latestLog]);

  // The most-recent check-in, but only while it's still "fresh". Drives BOTH
  // the home highlight and the journal hand-off (same MOOD_FRESHNESS_MS).
  const lastSavedMood: MoodId | null = (() => {
    if (!latestLog) return null;
    const loggedAt = new Date(latestLog.created_at).getTime();
    if (Date.now() - loggedAt > MOOD_FRESHNESS_MS) return null;
    return latestLog.mood_id;
  })();

  // Manual clear: tapping the active tile dismisses the home highlight (UI
  // ONLY — the logged check-in stays in history/Supabase). A new check-in
  // re-enables the highlight.
  const [highlightDismissed, setHighlightDismissed] = useState(false);
  useEffect(() => {
    setHighlightDismissed(false);
  }, [latestLog?.id]);

  const highlightedMood: MoodId | null = highlightDismissed
    ? null
    : lastSavedMood;

  // Fire a mood-aware celebration whenever a NEW mood becomes highlighted
  // (logging a check-in) — never on mount for an already-recent mood.
  const [burst, setBurst] = useState<{ mood: MoodId; key: number } | null>(
    null,
  );
  const prevHighlightRef = useRef<MoodId | null>(highlightedMood);
  useEffect(() => {
    if (highlightedMood && highlightedMood !== prevHighlightRef.current) {
      setBurst({ mood: highlightedMood, key: Date.now() });
    }
    prevHighlightRef.current = highlightedMood;
  }, [highlightedMood]);

  // Per-tile layout (relative to the mood-grid wrapper), captured on layout so
  // the celebration emits from the TAPPED tile's center, not the grid center.
  const tileLayouts = useRef<
    Partial<
      Record<MoodId, { x: number; y: number; width: number; height: number }>
    >
  >({});

  // Recommendations follow the most recent saved mood, falling back to the
  // dominant mood of today's logs (or calm as a final default).
  const activeMoodForRecs = lastSavedMood ?? dominantMood ?? "calm";
  // Home audio is mood-matched to the recent (3h-fresh) mood, falling back to
  // "calm" when there's none — deliberately NOT dominantMood. ONE track, rotated
  // per day: stable within a day, advances tomorrow.
  const audioTrack = useMemo(
    () =>
      getAudioTrackForMood(
        lastSavedMood ?? "calm",
        Math.floor(Date.now() / 86_400_000),
      ),
    [lastSavedMood],
  );
  // Stable shuffle: re-rolls only when the active mood changes, so the Watch
  // carousel surfaces variety across visits without reshuffling mid-scroll.
  const shuffledVideoRecs = useMemo(() => {
    const pool = getValidVideoRecommendations(activeMoodForRecs);
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool;
  }, [activeMoodForRecs]);

  const count = todayLogs.length;

  const renderLogCard = (log: MoodLog, horizontal: boolean) => {
    const cfg = getMoodById(log.mood_id);
    if (!cfg) return null;
    const stripeColor = colors[cfg.colorKey];
    return (
      <Pressable
        key={log.id}
        onPress={() => setViewingLog(log)}
        accessibilityRole="button"
        accessibilityLabel={`${cfg.label} check-in at ${formatTime(log.created_at)}`}
        style={{
          flexDirection: "row",
          alignItems: "stretch",
          backgroundColor: colors.bgSurface1,
          borderRadius: RADIUS.lg,
          overflow: "hidden",
          ...(horizontal
            ? { width: 260 }
            : {
                marginHorizontal: SPACING["2xl"],
                marginBottom: SPACING.sm,
              }),
        }}
      >
        <View style={{ width: 4, backgroundColor: stripeColor }} />
        <View
          style={{
            flex: 1,
            paddingHorizontal: SPACING.md,
            paddingVertical: SPACING.md,
            gap: 2,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: SPACING.sm,
              }}
            >
              <Icon name={cfg.iconName} size="sm" color={stripeColor} />
              <Text variant="bodyEmphasis" color={colors.textHigh}>
                {cfg.label}
              </Text>
            </View>
            <Text variant="caption" color={colors.textLow}>
              {formatTime(log.created_at)}
            </Text>
          </View>
          {log.note && log.note.trim().length > 0 ? (
            <Text
              variant="bodySm"
              color={colors.textMid}
              numberOfLines={2}
              style={{ fontStyle: "italic", marginTop: 4 }}
            >
              {log.note}
            </Text>
          ) : null}
          {log.pending ? (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: SPACING.xs,
                marginTop: 4,
              }}
            >
              <Icon name="RefreshCw" size="xs" color={colors.textLow} />
              <Text variant="caption" color={colors.textLow}>
                Saving when back online
              </Text>
            </View>
          ) : null}
        </View>
      </Pressable>
    );
  };

  if (showSkeleton) {
    return (
      <SafeScreen
        edges={["top"]}
        scrollable
        contentContainerStyle={{ paddingBottom: bottomPadding }}
      >
        <HomeSkeleton />
      </SafeScreen>
    );
  }

  return (
    <SafeScreen
      edges={["top"]}
      scrollable
      contentContainerStyle={{ paddingBottom: bottomPadding }}
    >
      {/* Row 1 — App branding + right-side actions */}
      <View
        style={{
          paddingHorizontal: SPACING["2xl"],
          paddingTop: SPACING.md,
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: SPACING.xs,
          }}
        >
          <Icon name="Leaf" size="sm" color={colors.accentPrimary} />
          <Text
            variant="bodyEmphasis"
            color={colors.textHigh}
            style={{
              fontFamily: FONTS.display,
              letterSpacing: 0.5,
            }}
          >
            Antar
          </Text>
        </View>

        <View
          style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}
        >
          <AnimatedPressable
            onPress={() => setMode(resolvedTheme === "dark" ? "light" : "dark")}
            haptic="light"
            hitSlop={8}
            accessibilityLabel={
              resolvedTheme === "dark"
                ? "Switch to light theme"
                : "Switch to dark theme"
            }
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: softAccent(colors.accentPrimary, 0.15),
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon
              name={resolvedTheme === "dark" ? "Sun" : "Moon"}
              size="lg"
              color={colors.accentPrimary}
            />
          </AnimatedPressable>
        </View>
      </View>

      {/* Row 2 — Greeting */}
      <View
        style={{
          paddingHorizontal: SPACING["2xl"],
          marginTop: SPACING.lg,
        }}
      >
        <Text variant="h1" color={colors.textHigh}>
          {greeting}, {displayName}.
        </Text>
      </View>

      {/* Gentle prompt when nothing logged yet today */}
      {todayLogs.length === 0 ? (
        <View
          style={{
            paddingHorizontal: SPACING["2xl"],
            marginTop: SPACING.md,
          }}
        >
          <Text variant="bodySm" color={colors.textMid} align="center">
            How are you feeling? Tap a mood to check in.
          </Text>
        </View>
      ) : null}

      {/* Mood grid */}
      <View
        style={{
          paddingHorizontal: SPACING["2xl"],
          marginTop: SPACING.md,
        }}
      >
        <View style={{ position: "relative" }}>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: SPACING.md,
            }}
          >
            {MOODS.map((mood) => (
              <View
                key={mood.id}
                style={{ width: "30%" }}
                onLayout={(e) => {
                  tileLayouts.current[mood.id] = e.nativeEvent.layout;
                }}
              >
                <MoodTile
                  mood={mood}
                  isHighlighted={highlightedMood === mood.id}
                  onPress={() => {
                    if (highlightedMood === mood.id) {
                      // Tap the active mood to clear the home highlight (UI
                      // only — the logged check-in stays in history).
                      setHighlightDismissed(true);
                    } else {
                      setActiveMoodSheet(mood.id);
                    }
                  }}
                />
              </View>
            ))}
          </View>
          {burst
            ? (() => {
                // Emit from the tapped tile's center (falls back to grid-center
                // only if that tile hasn't reported its layout yet).
                const l = tileLayouts.current[burst.mood];
                return (
                  <MoodBurst
                    key={burst.key}
                    color={colors[getMoodById(burst.mood)!.colorKey]}
                    celebratory={
                      getMoodById(burst.mood)!.valence === "positive"
                    }
                    onDone={() => setBurst(null)}
                    originX={l ? l.x + l.width / 2 : undefined}
                    originY={l ? l.y + l.height / 2 : undefined}
                  />
                );
              })()
            : null}
        </View>
      </View>

      {/* Today's Reflection */}
      <View
        style={{
          paddingHorizontal: SPACING["2xl"],
          marginTop: SPACING.xl,
        }}
      >
        <Card tier={1}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.sm,
            }}
          >
            <Icon name="Sparkles" size="sm" color={colors.accentWarm} />
            <Text variant="bodyEmphasis" color={colors.textHigh}>
              Today's Reflection
            </Text>
          </View>
          <Text
            variant="bodyLg"
            color={colors.textHigh}
            style={{ marginTop: SPACING.md, fontStyle: "italic" }}
          >
            {reflection.quote}
          </Text>
          <Text
            variant="body"
            color={colors.textMid}
            style={{ marginTop: SPACING.sm }}
          >
            {reflection.body}
          </Text>
        </Card>
      </View>

      {/* Quick Actions */}
      <View
        style={{
          paddingHorizontal: SPACING["2xl"],
          marginTop: SPACING.xl,
        }}
      >
        <Text variant="label" uppercase color={colors.textLow}>
          Quick actions
        </Text>

        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: SPACING.md,
            marginTop: SPACING.md,
          }}
        >
          <View style={{ width: "30%" }}>
            <QuickActionTile
              iconName="Wind"
              title="Breathe"
              subtitle="Release focus"
              accessibilityLabel="Open breathing studio"
              onPress={() => router.push("/breathing" as never)}
            />
          </View>

          <View style={{ width: "30%" }}>
            <QuickActionTile
              iconName="NotebookPen"
              title="Journal"
              subtitle="Record thoughts"
              accessibilityLabel="Open journal"
              onPress={() => {
                // Carry the user's recent check-in (null if none in the last
                // ~3h) so the journal opens pre-filled with it, just this once.
                useMoodStore.getState().setPendingJournalMood(lastSavedMood);
                router.push("/(tabs)/journal" as never);
              }}
            />
          </View>

          <View style={{ width: "30%" }}>
            <QuickActionTile
              iconName="MessageCircle"
              title="Anchor"
              subtitle="Reflect together"
              accessibilityLabel="Anchor chat"
              onPress={() => router.push("/(tabs)/chat" as never)}
            />
          </View>
        </View>
      </View>

      {/* Support shortcut */}
      <AnimatedPressable
        onPress={() => router.push("/care")}
        haptic="none"
        accessibilityLabel="Open support — crisis lines and people in your corner"
        style={{
          marginHorizontal: SPACING["2xl"],
          marginTop: SPACING.md,
          flexDirection: "row",
          alignItems: "center",
          gap: SPACING.md,
          paddingHorizontal: SPACING.lg,
          paddingVertical: SPACING.md,
          borderRadius: RADIUS.lg,
          backgroundColor: colors.bgSurface1,
          borderWidth: 1,
          borderColor: colors.borderSubtle,
        }}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: softAccent(colors.accentWarm, 0.15),
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name="LifeBuoy" size="sm" color={colors.accentWarm} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="bodyEmphasis" color={colors.textHigh}>
            Need support?
          </Text>
          <Text
            variant="caption"
            color={colors.textMid}
            style={{ marginTop: 2 }}
          >
            Crisis lines and people in your corner
          </Text>
        </View>
        <Icon name="ChevronRight" size="sm" color={colors.textLow} />
      </AnimatedPressable>

      {/* Today's Timeline */}
      {todayLogs.length > 0 ? (
        <View style={{ marginTop: SPACING.xl }}>
          <View
            style={{
              paddingHorizontal: SPACING["2xl"],
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "flex-end",
            }}
          >
            <View>
              <Text variant="label" uppercase color={colors.textLow}>
                Today's check-ins
              </Text>
              <Text
                variant="bodySm"
                color={colors.textMid}
                style={{ marginTop: 2 }}
              >
                {count} {count === 1 ? "moment captured" : "moments captured"}
              </Text>
            </View>
          </View>

          {todayLogs.length > 5 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{
                gap: SPACING.sm,
                paddingHorizontal: SPACING["2xl"],
                marginTop: SPACING.md,
              }}
            >
              {todayLogs.map((log) => renderLogCard(log, true))}
            </ScrollView>
          ) : (
            <View style={{ marginTop: SPACING.md }}>
              {todayLogs.map((log) => renderLogCard(log, false))}
            </View>
          )}
        </View>
      ) : null}

      {/* For Your Day — needs network for remote thumbnails + audio streams */}
      {isOffline ? (
        <View style={{ minHeight: 260, marginTop: SPACING.xl }}>
          <CheckNetwork
            title="Calming media needs a connection"
            subtitle="Your moods and notes are still saved offline."
          />
        </View>
      ) : (
      <View style={{ marginTop: SPACING.xl }}>
        <View
          style={{
            paddingHorizontal: SPACING["2xl"],
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "flex-start",
          }}
        >
          <View style={{ flex: 1, marginRight: SPACING.md }}>
            <Text variant="label" uppercase color={colors.textLow}>
              {lastSavedMood ? MOOD_SECTION_TITLES[lastSavedMood] : "For your day"}
            </Text>
            <Text
              variant="bodySm"
              color={colors.textMid}
              style={{ marginTop: 4 }}
            >
              Sounds matched to how you feel
            </Text>
          </View>
        </View>

        <View
          style={{
            gap: SPACING.sm,
            paddingHorizontal: SPACING["2xl"],
            marginTop: SPACING.md,
          }}
        >
          <AudioRow recommendation={audioTrack} />
        </View>

        {/* Watch — video posters */}
        {(() => {
          const videoRecs = shuffledVideoRecs;
          if (videoRecs.length === 0) return null;
          return (
            <View style={{ marginTop: SPACING.lg }}>
              <Text
                variant="label"
                uppercase
                color={colors.textLow}
                style={{
                  letterSpacing: 1,
                  paddingHorizontal: SPACING["2xl"],
                  marginBottom: SPACING.sm,
                }}
              >
                Watch
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                  gap: SPACING.md,
                  paddingHorizontal: SPACING["2xl"],
                }}
              >
                {videoRecs.slice(0, 5).map((rec) => (
                  <MediaCard
                    key={rec.id}
                    recommendation={rec}
                    variant="compact"
                  />
                ))}
              </ScrollView>
            </View>
          );
        })()}
      </View>
      )}

      <View style={{ height: SPACING["3xl"] }} />

      <MoodSheet
        moodId={activeMoodSheet}
        onClose={() => setActiveMoodSheet(null)}
      />

      {/* Mood log detail */}
      <Modal
        animationType="slide"
        transparent
        visible={viewingLog !== null}
        onRequestClose={() => setViewingLog(null)}
      >
        <Pressable
          onPress={() => setViewingLog(null)}
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.5)",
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
              paddingBottom: insets.bottom + SPACING["2xl"],
              maxHeight: "80%",
            }}
          >
            {viewingLog
              ? (() => {
                  const mood = MOODS.find((m) => m.id === viewingLog.mood_id);
                  const moodColorVal = mood
                    ? colors[mood.colorKey]
                    : colors.textMid;
                  const allActions = getCopingActions(viewingLog.mood_id);
                  const doneActions = viewingLog.completed_actions ?? [];
                  return (
                    <>
                      {/* Drag indicator */}
                      <View
                        style={{
                          width: 36,
                          height: 4,
                          borderRadius: 2,
                          backgroundColor: colors.borderDefault,
                          alignSelf: "center",
                          marginBottom: SPACING.lg,
                        }}
                      />

                      {/* Header: mood + time */}
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: SPACING.md,
                          marginBottom: SPACING.lg,
                        }}
                      >
                        <View
                          style={{
                            width: 48,
                            height: 48,
                            borderRadius: 24,
                            backgroundColor: softAccent(moodColorVal, 0.2),
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {mood ? (
                            <Icon
                              name={mood.iconName}
                              size="md"
                              color={moodColorVal}
                            />
                          ) : null}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text variant="h3" color={colors.textHigh}>
                            {mood?.label ?? "Mood"}
                          </Text>
                          <Text variant="caption" color={colors.textMid}>
                            {formatLogTime(viewingLog.created_at)}
                          </Text>
                        </View>
                        <Pressable
                          onPress={() => setViewingLog(null)}
                          hitSlop={8}
                          accessibilityRole="button"
                          accessibilityLabel="Close"
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: 18,
                            backgroundColor: colors.bgSurface2,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Icon
                            name="X"
                            size="sm"
                            color={colors.textMid}
                          />
                        </Pressable>
                      </View>

                      <ScrollView showsVerticalScrollIndicator={false}>
                        {viewingLog.note ? (
                          <View style={{ marginBottom: SPACING.lg }}>
                            <Text
                              variant="micro"
                              uppercase
                              color={colors.textLow}
                              style={{
                                letterSpacing: 1,
                                marginBottom: SPACING.xs,
                              }}
                            >
                              Your note
                            </Text>
                            <Text
                              variant="body"
                              color={colors.textHigh}
                              style={{
                                fontStyle: "italic",
                                lineHeight: 22,
                              }}
                            >
                              {viewingLog.note}
                            </Text>
                          </View>
                        ) : null}

                        {doneActions.length > 0 ? (
                          <View>
                            <Text
                              variant="micro"
                              uppercase
                              color={colors.textLow}
                              style={{
                                letterSpacing: 1,
                                marginBottom: SPACING.sm,
                              }}
                            >
                              What you did
                            </Text>
                            {allActions
                              .filter((a) => doneActions.includes(a.id))
                              .map((a) => (
                                <View
                                  key={a.id}
                                  style={{
                                    flexDirection: "row",
                                    alignItems: "center",
                                    gap: SPACING.sm,
                                    marginBottom: SPACING.xs,
                                  }}
                                >
                                  <View
                                    style={{
                                      width: 20,
                                      height: 20,
                                      borderRadius: 5,
                                      backgroundColor: colors.accentPrimary,
                                      alignItems: "center",
                                      justifyContent: "center",
                                    }}
                                  >
                                    <Icon
                                      name="Check"
                                      size="xs"
                                      color={colors.bgBase}
                                    />
                                  </View>
                                  <Text
                                    variant="bodySm"
                                    color={colors.textHigh}
                                    style={{ flex: 1 }}
                                  >
                                    {a.label}
                                  </Text>
                                </View>
                              ))}
                          </View>
                        ) : null}

                        {!viewingLog.note && doneActions.length === 0 ? (
                          <Text
                            variant="bodySm"
                            color={colors.textMid}
                            style={{ fontStyle: "italic" }}
                          >
                            Just a quiet check-in. No note added.
                          </Text>
                        ) : null}
                      </ScrollView>
                    </>
                  );
                })()
              : null}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeScreen>
  );
}

function QuickActionTile({
  iconName,
  title,
  subtitle,
  accessibilityLabel,
  onPress,
}: {
  iconName: string;
  title: string;
  subtitle: string;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <AnimatedPressable
      onPress={onPress}
      haptic="none"
      accessibilityLabel={accessibilityLabel}
      style={{
        aspectRatio: 1,
        backgroundColor: colors.bgSurface1,
        borderRadius: RADIUS.xl,
        borderWidth: 1,
        borderColor: colors.borderSubtle,
        alignItems: "center",
        justifyContent: "center",
        gap: SPACING.sm,
        paddingHorizontal: SPACING.sm,
      }}
    >
      <Icon name={iconName} size="lg" color={colors.accentPrimary} />
      <View style={{ alignItems: "center" }}>
        <Text
          style={{
            fontFamily: FONTS.display,
            fontSize: 13,
            lineHeight: 16,
            color: colors.textHigh,
            textAlign: "center",
          }}
        >
          {title}
        </Text>
        <Text
          style={{
            fontFamily: FONTS.body,
            fontSize: 11,
            lineHeight: 14,
            color: colors.textMid,
            textAlign: "center",
            marginTop: 2,
          }}
        >
          {subtitle}
        </Text>
      </View>
    </AnimatedPressable>
  );
}

