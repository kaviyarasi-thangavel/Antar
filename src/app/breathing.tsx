import { useCallback, useEffect, useRef, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { router } from "expo-router";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";

import SafeScreen from "@/components/layout/SafeScreen";
import Icon from "@/components/ui/Icon";
import AnimatedPressable from "@/components/ui/Pressable";
import { EASING } from "@/constants/motion";
import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { RADIUS, SPACING } from "@/constants/spacing";
import { FONTS } from "@/constants/typography";
import {
  TECHNIQUES,
  getTechniqueById,
  type LevelId,
} from "@/lib/breathing/techniques";
import { saveBreathingSession } from "@/lib/supabase/breathing";
import { useAuthStore } from "@/stores/authStore";
import { useConfirmStore } from "@/stores/confirmStore";
import { useToastStore } from "@/stores/toastStore";

const INITIAL_SCALE = 0.75;
const CIRCLE_SIZE = 240;
const OUTER_RING_SIZE = 200;
const INNER_RING_SIZE = 160;
const CYCLES_PER_SESSION = 10;

const LEVELS: LevelId[] = ["beginner", "intermediate", "advanced"];

const TECHNIQUE_ICONS: Record<string, string> = {
  box: "Wind",
  "478": "Activity",
  "physiological-sigh": "RefreshCw",
};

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

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function BreathingScreen() {
  const { colors } = useTheme();
  const user = useAuthStore((s) => s.user);

  const [selectedTechniqueId, setSelectedTechniqueId] =
    useState<string>("box");
  const [selectedLevelId, setSelectedLevelId] = useState<LevelId>("beginner");
  const [isRunning, setIsRunning] = useState(false);
  const [currentPhaseIndex, setCurrentPhaseIndex] = useState(0);
  const [phaseElapsed, setPhaseElapsed] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [completedCycles, setCompletedCycles] = useState(0);

  const breathScale = useSharedValue(INITIAL_SCALE);

  const technique = getTechniqueById(selectedTechniqueId);
  const level = technique?.levels[selectedLevelId];
  const currentPhase = level?.phases[currentPhaseIndex];

  const cycleMs = level
    ? level.phases.reduce((sum, phase) => sum + phase.durationMs, 0)
    : 0;
  const totalDurationMs = cycleMs * CYCLES_PER_SESSION;
  const totalDurationSeconds = Math.floor(totalDurationMs / 1000);

  const handleCompleteRef = useRef<() => void>(() => {});

  const resetSessionState = useCallback(() => {
    setIsRunning(false);
    setCurrentPhaseIndex(0);
    setPhaseElapsed(0);
    setElapsedSeconds(0);
    setCompletedCycles(0);
    breathScale.value = withTiming(INITIAL_SCALE, { duration: 600 });
  }, [breathScale]);

  const handleSelectTechnique = (id: string) => {
    safeHaptic(() => Haptics.selectionAsync());
    const next = getTechniqueById(id);
    if (!next) return;
    setSelectedTechniqueId(id);
    setSelectedLevelId(next.defaultLevel);
    resetSessionState();
  };

  const handleSelectLevel = (id: LevelId) => {
    safeHaptic(() => Haptics.selectionAsync());
    setSelectedLevelId(id);
    resetSessionState();
  };

  const handleToggleRunning = () => {
    safeHaptic(() => Haptics.selectionAsync());
    if (!isRunning) {
      setPhaseElapsed(0);
    }
    setIsRunning((r) => !r);
  };

  const handleReset = () => {
    safeHaptic(() => Haptics.selectionAsync());
    resetSessionState();
  };

  const handleComplete = useCallback(async () => {
    if (!technique || !user) {
      resetSessionState();
      router.back();
      return;
    }
    setIsRunning(false);
    const { error } = await saveBreathingSession(
      user.id,
      selectedTechniqueId,
      elapsedSeconds,
      true,
    );
    if (error) {
      console.warn("[breathing] save failed", error);
      useToastStore.getState().show({
        message: "Couldn't save session.",
        type: "error",
      });
    } else {
      useToastStore.getState().show({
        message: "Session complete. Well done.",
        type: "success",
      });
    }
    safeHaptic(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    );
    resetSessionState();
    router.back();
  }, [
    technique,
    user,
    selectedTechniqueId,
    elapsedSeconds,
    resetSessionState,
  ]);

  useEffect(() => {
    handleCompleteRef.current = handleComplete;
  }, [handleComplete]);

  const handleClose = async () => {
    if (elapsedSeconds > 10 && technique && user) {
      useConfirmStore.getState().show({
        title: "End this session?",
        message: "Your progress will be saved.",
        confirmLabel: "End",
        icon: "X",
        onConfirm: async () => {
          setIsRunning(false);
          const { error } = await saveBreathingSession(
            user.id,
            selectedTechniqueId,
            elapsedSeconds,
            false,
          );
          if (error) console.warn("[breathing] save failed", error);
          router.back();
        },
      });
      return;
    }
    router.back();
  };

  // Phase loop — animates breathScale and schedules the next phase.
  useEffect(() => {
    if (!isRunning || !currentPhase || !level) return;

    safeHaptic(() =>
      Haptics.impactAsync(
        currentPhase.label === "Inhale"
          ? Haptics.ImpactFeedbackStyle.Medium
          : Haptics.ImpactFeedbackStyle.Light,
      ),
    );

    breathScale.value = withTiming(currentPhase.targetScale, {
      duration: currentPhase.durationMs,
      easing: EASING.emphasized,
    });

    const phaseTimeout = setTimeout(() => {
      const nextPhaseIndex = (currentPhaseIndex + 1) % level.phases.length;
      if (nextPhaseIndex === 0) {
        setCompletedCycles((c) => {
          const next = c + 1;
          if (next >= CYCLES_PER_SESSION) {
            setTimeout(() => handleCompleteRef.current(), 0);
          }
          return next;
        });
      }
      setCurrentPhaseIndex(nextPhaseIndex);
      setPhaseElapsed(0);
    }, currentPhase.durationMs);

    return () => clearTimeout(phaseTimeout);
  }, [
    isRunning,
    currentPhaseIndex,
    currentPhase?.label,
    currentPhase?.durationMs,
    currentPhase?.targetScale,
    level,
    breathScale,
    currentPhase,
  ]);

  useEffect(() => {
    if (!isRunning) return;
    const tick = setInterval(() => {
      setPhaseElapsed((p) => p + 100);
    }, 100);
    return () => clearInterval(tick);
  }, [isRunning]);

  useEffect(() => {
    if (!isRunning) return;
    const tick = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(tick);
  }, [isRunning]);

  // Animated styles
  const innerRingStyle = useAnimatedStyle(() => ({
    transform: [{ scale: breathScale.value }],
  }));

  const outerRingStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.92 + (breathScale.value - 0.75) * 0.8 }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.85 + (breathScale.value - 0.75) * 0.6 }],
    opacity: 0.3 + (breathScale.value - 0.75) * 0.3,
  }));

  // Display values
  const phaseCountdown = currentPhase
    ? Math.max(1, Math.ceil((currentPhase.durationMs - phaseElapsed) / 1000))
    : 0;
  const phaseLabel = isRunning ? currentPhase?.label ?? "Ready" : "Ready";
  const previewSeconds = level?.phases[0]
    ? Math.ceil(level.phases[0].durationMs / 1000)
    : 0;
  const countdownDisplay = isRunning ? phaseCountdown : previewSeconds;

  const progressPercent =
    totalDurationSeconds > 0
      ? Math.min(100, (elapsedSeconds / totalDurationSeconds) * 100)
      : 0;
  const canComplete = elapsedSeconds > 10;
  const currentCycle = Math.min(completedCycles + 1, CYCLES_PER_SESSION);

  return (
    <SafeScreen edges={["top", "bottom"]} scrollable>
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
        <AnimatedPressable
          onPress={handleClose}
          haptic="none"
          hitSlop={12}
          accessibilityLabel="Close breathing studio"
          style={{
            width: 36,
            height: 36,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name="ChevronLeft" size="lg" color={colors.textHigh} />
        </AnimatedPressable>
        <Text variant="h2" color={colors.textHigh}>
          Breath Studio
        </Text>
        <View style={{ width: 36, height: 36 }} />
      </View>

      <View style={{ height: SPACING.md }} />

      {/* Subtitle */}
      <View style={{ paddingHorizontal: SPACING["2xl"] }}>
        <Text
          variant="bodySm"
          color={colors.textMid}
          align="center"
          style={{ fontStyle: "italic" }}
        >
          A gentle reset for any time of day.
        </Text>
      </View>

      <View style={{ height: SPACING["2xl"] }} />

      {/* Technique picker */}
      <View style={{ paddingHorizontal: SPACING["2xl"] }}>
        <Text
          variant="label"
          uppercase
          color={colors.textLow}
          style={{ letterSpacing: 1 }}
        >
          Technique
        </Text>
      </View>

      <View style={{ height: SPACING.sm }} />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: SPACING["2xl"],
          gap: SPACING.md,
        }}
      >
        {TECHNIQUES.map((t) => {
          const isSelected = t.id === selectedTechniqueId;
          const previewLevel =
            t.levels[isSelected ? selectedLevelId : t.defaultLevel];
          const iconName = TECHNIQUE_ICONS[t.id] ?? "Wind";
          return (
            <Pressable
              key={t.id}
              onPress={() => handleSelectTechnique(t.id)}
              accessibilityRole="button"
              accessibilityLabel={`${t.name}, ${t.shortDescription}`}
              accessibilityState={{ selected: isSelected }}
              style={{
                width: 200,
                padding: SPACING.md,
                borderRadius: RADIUS.lg,
                backgroundColor: isSelected
                  ? colors.bgSurface2
                  : colors.bgSurface1,
                borderWidth: 1,
                borderColor: isSelected
                  ? colors.accentPrimary
                  : colors.borderSubtle,
              }}
            >
              <Icon
                name={iconName}
                size="md"
                color={isSelected ? colors.accentPrimary : colors.textMid}
              />
              <View style={{ height: SPACING.sm }} />
              <Text
                variant="bodyEmphasis"
                color={colors.textHigh}
                numberOfLines={2}
              >
                {t.name}
              </Text>
              <View style={{ height: SPACING.xs }} />
              <Text
                variant="caption"
                color={colors.textMid}
                numberOfLines={3}
              >
                {t.shortDescription}
              </Text>
              <View style={{ height: SPACING.sm }} />
              <View
                style={{
                  alignSelf: "flex-start",
                  paddingHorizontal: SPACING.sm,
                  paddingVertical: 2,
                  borderRadius: RADIUS.sm,
                  backgroundColor: hexToRgba(colors.accentWarm, 0.18),
                }}
              >
                <Text
                  color={colors.accentWarm}
                  style={{
                    fontFamily: FONTS.bodySemibold,
                    fontSize: 10,
                    lineHeight: 14,
                    letterSpacing: 1,
                  }}
                >
                  {previewLevel.patternLabel}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={{ height: SPACING.lg }} />

      {/* Level pills */}
      <View style={{ paddingHorizontal: SPACING["2xl"] }}>
        <Text
          variant="label"
          uppercase
          color={colors.textLow}
          style={{ letterSpacing: 1 }}
        >
          Rhythm depth
        </Text>
      </View>

      <View style={{ height: SPACING.sm }} />

      {technique ? (
        <View
          style={{
            flexDirection: "row",
            gap: SPACING.sm,
            paddingHorizontal: SPACING["2xl"],
          }}
        >
          {LEVELS.map((lvl) => {
            const isActive = lvl === selectedLevelId;
            const lvlData = technique.levels[lvl];
            return (
              <Pressable
                key={lvl}
                onPress={() => handleSelectLevel(lvl)}
                accessibilityRole="button"
                accessibilityLabel={`${lvlData.label} level, ${lvlData.patternLabel}`}
                accessibilityState={{ selected: isActive }}
                style={{
                  flex: 1,
                  paddingHorizontal: SPACING.sm,
                  paddingVertical: SPACING.sm + 2,
                  borderRadius: RADIUS.full,
                  alignItems: "center",
                  backgroundColor: isActive
                    ? hexToRgba(colors.accentPrimary, 0.15)
                    : "transparent",
                  borderWidth: 1,
                  borderColor: isActive
                    ? colors.accentPrimary
                    : colors.borderSubtle,
                }}
              >
                <Text
                  variant="bodySm"
                  color={isActive ? colors.accentPrimary : colors.textMid}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {lvlData.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <View style={{ height: SPACING.sm }} />

      {level ? (
        <View style={{ paddingHorizontal: SPACING["3xl"] }}>
          <Text variant="caption" color={colors.textLow} align="center">
            {level.description}
          </Text>
        </View>
      ) : null}

      <View style={{ height: SPACING["3xl"] }} />

      {/* Breathing player */}
      <View style={{ alignItems: "center" }}>
        <View
          style={{
            width: CIRCLE_SIZE,
            height: CIRCLE_SIZE,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {/* Soft glow */}
          <Animated.View
            style={[
              {
                position: "absolute",
                width: CIRCLE_SIZE,
                height: CIRCLE_SIZE,
                borderRadius: CIRCLE_SIZE / 2,
                overflow: "hidden",
              },
              glowStyle,
            ]}
          >
            <LinearGradient
              colors={[
                hexToRgba(colors.accentPrimary, 0.3),
                hexToRgba(colors.accentPrimary, 0),
              ]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={StyleSheet.absoluteFillObject}
            />
          </Animated.View>

          {/* Outer ring */}
          <Animated.View
            style={[
              {
                position: "absolute",
                width: OUTER_RING_SIZE,
                height: OUTER_RING_SIZE,
                borderRadius: OUTER_RING_SIZE / 2,
                borderWidth: 1.5,
                borderColor: hexToRgba(colors.accentPrimary, 0.4),
              },
              outerRingStyle,
            ]}
          />

          {/* Inner ring */}
          <Animated.View
            style={[
              {
                position: "absolute",
                width: INNER_RING_SIZE,
                height: INNER_RING_SIZE,
                borderRadius: INNER_RING_SIZE / 2,
                borderWidth: 2,
                borderColor: colors.accentPrimary,
              },
              innerRingStyle,
            ]}
          />

          {/* Label + countdown */}
          <View style={{ alignItems: "center" }}>
            <Text
              variant="micro"
              uppercase
              color={colors.accentPrimary}
              style={{ letterSpacing: 2 }}
            >
              {phaseLabel}
            </Text>
            <View style={{ height: SPACING.xs }} />
            <Text
              color={colors.textHigh}
              style={{
                fontFamily: FONTS.display,
                fontSize: 40,
                lineHeight: 48,
                fontVariant: ["tabular-nums"],
              }}
            >
              {countdownDisplay}
            </Text>
          </View>
        </View>
      </View>

      <View style={{ height: SPACING.xl }} />

      {/* Progress + time + cycle counter */}
      <View style={{ paddingHorizontal: SPACING["4xl"] }}>
        <View
          style={{
            height: 2,
            backgroundColor: colors.borderSubtle,
            borderRadius: 1,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              height: 2,
              width: `${progressPercent}%` as `${number}%`,
              backgroundColor: colors.accentPrimary,
            }}
          />
        </View>
      </View>

      <View style={{ height: SPACING.sm }} />

      <Text
        variant="bodyLg"
        color={colors.textHigh}
        align="center"
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {formatTime(elapsedSeconds)} / {formatTime(totalDurationSeconds)}
      </Text>

      <View style={{ height: SPACING.xs }} />

      <Text variant="caption" color={colors.textMid} align="center">
        Cycle {currentCycle} of {CYCLES_PER_SESSION}
      </Text>

      <View style={{ height: SPACING.xl }} />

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
          onPress={handleReset}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Reset session"
          style={{
            width: 44,
            height: 44,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name="RotateCcw" size="md" color={colors.textMid} />
        </Pressable>

        <Pressable
          onPress={handleToggleRunning}
          accessibilityRole="button"
          accessibilityLabel={isRunning ? "Pause" : "Start"}
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: colors.accentPrimary,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon
            name={isRunning ? "Pause" : "Play"}
            size="xl"
            color={colors.bgBase}
            fill={colors.bgBase}
          />
        </Pressable>

        <Pressable
          onPress={canComplete ? handleComplete : undefined}
          disabled={!canComplete}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Complete session"
          accessibilityState={{ disabled: !canComplete }}
          style={{
            width: 44,
            height: 44,
            alignItems: "center",
            justifyContent: "center",
            opacity: canComplete ? 1 : 0.4,
          }}
        >
          <Icon
            name="Check"
            size="md"
            color={canComplete ? colors.accentPrimary : colors.textMid}
          />
        </Pressable>
      </View>

      <View style={{ height: SPACING["2xl"] }} />
    </SafeScreen>
  );
}
