import { useState } from "react";
import { Pressable, View } from "react-native";
import * as Haptics from "expo-haptics";

import SafeScreen from "@/components/layout/SafeScreen";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { FONTS } from "@/constants/typography";
import { RADIUS, SPACING } from "@/constants/spacing";
import { completeOnboarding } from "@/lib/supabase/profiles";
import { useAuthStore } from "@/stores/authStore";
import { useToastStore } from "@/stores/toastStore";

type StressLevel = "rarely" | "sometimes" | "often" | "most-days";

interface StressOption {
  id: StressLevel;
  label: string;
  subtitle: string;
}

const STRESS_OPTIONS: StressOption[] = [
  {
    id: "rarely",
    label: "Rarely",
    subtitle: "You're in a steady season — let's protect it.",
  },
  {
    id: "sometimes",
    label: "Sometimes",
    subtitle: "Some waves today. We're here for it.",
  },
  {
    id: "often",
    label: "Often",
    subtitle: "Heavy lately. One small step at a time.",
  },
  {
    id: "most-days",
    label: "Most days",
    subtitle: "We see you. Let's lighten the load.",
  },
];

interface GoalOption {
  id: string;
  icon: string;
  title: string;
  subtitle: string;
}

const GOALS: GoalOption[] = [
  {
    id: "reduce-anxiety",
    icon: "Wind",
    title: "Reduce anxiety",
    subtitle: "Soften everyday worry",
  },
  {
    id: "sleep-better",
    icon: "Moon",
    title: "Sleep better",
    subtitle: "Wind down with intention",
  },
  {
    id: "find-calm",
    icon: "Leaf",
    title: "Find calm",
    subtitle: "Pause without scrolling",
  },
  {
    id: "be-present",
    icon: "Compass",
    title: "Be more present",
    subtitle: "Notice small moments",
  },
  {
    id: "daily-practice",
    icon: "Sun",
    title: "Build a practice",
    subtitle: "Show up a little each day",
  },
  {
    id: "track-moods",
    icon: "Heart",
    title: "Track my moods",
    subtitle: "See your patterns",
  },
];

export default function OnboardingScreen() {
  const { colors, resolvedTheme } = useTheme();

  const accentTint =
    resolvedTheme === "light"
      ? "rgba(20, 168, 154, 0.10)"
      : "rgba(79, 209, 197, 0.10)";

  const [stressLevel, setStressLevel] = useState<StressLevel | null>(null);
  const [goals, setGoals] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const selectedStressSubtitle =
    STRESS_OPTIONS.find((o) => o.id === stressLevel)?.subtitle ?? "";

  const handleSelectStress = (level: StressLevel) => {
    Haptics.selectionAsync().catch(() => {});
    setStressLevel(level);
  };

  const handleToggleGoal = (id: string) => {
    Haptics.selectionAsync().catch(() => {});
    setGoals((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id],
    );
  };

  const handleContinue = async () => {
    if (!stressLevel || isSaving) return;
    const user = useAuthStore.getState().user;
    if (!user) {
      useToastStore.getState().show({
        message: "Please sign in to continue.",
        type: "error",
      });
      return;
    }

    setIsSaving(true);
    try {
      console.log("[onboarding] save:", { stressLevel, goals });
      const { error } = await completeOnboarding(user.id, stressLevel, goals);
      if (error) {
        console.warn("[onboarding] save failed", error);
        useToastStore.getState().show({
          message: "Couldn't save. Please try again.",
          type: "error",
        });
        return;
      }
      await useAuthStore.getState().refreshProfile();
      // Root layout routes to /(tabs) once onboarded_at is set.
    } finally {
      setIsSaving(false);
    }
  };

  const handleSkip = async () => {
    if (isSaving) return;
    const user = useAuthStore.getState().user;
    if (!user) return;

    setIsSaving(true);
    try {
      console.log("[onboarding] skip");
      const { error } = await completeOnboarding(user.id, null, []);
      if (error) {
        console.warn("[onboarding] skip failed", error);
        useToastStore.getState().show({
          message: "Couldn't save. Please try again.",
          type: "error",
        });
        return;
      }
      await useAuthStore.getState().refreshProfile();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeScreen edges={["top", "bottom"]} scrollable={false} keyboardAvoiding={false}>
      <View
        style={{ flex: 1, paddingHorizontal: SPACING["2xl"], paddingTop: SPACING.lg }}
      >
        <View>
          <Text variant="h1" align="center">
            Let&apos;s tune Antar to you.
          </Text>
          <Text
            variant="bodyLg"
            color={colors.textMid}
            align="center"
            style={{ marginTop: SPACING.xs }}
          >
            Change anything any time.
          </Text>
        </View>

        <View style={{ marginTop: SPACING["2xl"] }}>
          <Text variant="label" uppercase color={colors.textLow}>
            How&apos;s your stress lately?
          </Text>

          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: SPACING.sm,
              marginTop: SPACING.md,
            }}
          >
            {STRESS_OPTIONS.map((opt) => {
              const selected = stressLevel === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => handleSelectStress(opt.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={opt.label}
                  disabled={isSaving}
                  style={{
                    paddingHorizontal: SPACING.lg,
                    paddingVertical: SPACING.sm + 2,
                    borderRadius: RADIUS.full,
                    backgroundColor: selected ? accentTint : colors.bgSurface1,
                    borderWidth: selected ? 2 : 1,
                    borderColor: selected
                      ? colors.accentPrimary
                      : colors.borderSubtle,
                  }}
                >
                  <Text
                    variant="bodySm"
                    color={selected ? colors.accentPrimary : colors.textHigh}
                    numberOfLines={1}
                    style={{ lineHeight: 20 }}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View
            style={{
              minHeight: 18,
              marginTop: SPACING.sm,
              paddingHorizontal: SPACING.lg,
            }}
          >
            <Text variant="caption" color={colors.textMid} align="center">
              {selectedStressSubtitle}
            </Text>
          </View>
        </View>

        <View style={{ marginTop: SPACING.xl }}>
          <Text variant="label" uppercase color={colors.textLow}>
            What brings you here?
          </Text>

          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: SPACING.md,
              marginTop: SPACING.md,
            }}
          >
            {GOALS.map((goal) => {
              const selected = goals.includes(goal.id);
              return (
                <Pressable
                  key={goal.id}
                  onPress={() => handleToggleGoal(goal.id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={goal.title}
                  disabled={isSaving}
                  style={{
                    width: "47%",
                    aspectRatio: 1.6,
                    borderRadius: RADIUS.lg,
                    padding: SPACING.md,
                    backgroundColor: selected ? accentTint : colors.bgSurface1,
                    borderWidth: selected ? 2 : 1,
                    borderColor: selected
                      ? colors.accentPrimary
                      : colors.borderDefault,
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                  }}
                >
                  <View
                    style={{
                      width: "100%",
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <Icon
                      name={goal.icon}
                      size="sm"
                      color={selected ? colors.accentPrimary : colors.textMid}
                    />
                    {selected ? (
                      <Icon name="Check" size="sm" color={colors.accentPrimary} />
                    ) : null}
                  </View>
                  <View style={{ width: "100%" }}>
                    <Text
                      color={colors.textHigh}
                      numberOfLines={1}
                      style={{
                        fontFamily: FONTS.displaySemi,
                        fontSize: 15,
                        lineHeight: 20,
                      }}
                    >
                      {goal.title}
                    </Text>
                    <Text
                      variant="caption"
                      color={colors.textMid}
                      numberOfLines={1}
                    >
                      {goal.subtitle}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ flex: 1 }} />

        <Button
          variant="primary"
          size="md"
          label="Continue"
          onPress={() => {
            handleContinue();
          }}
          disabled={!stressLevel || isSaving}
          loading={isSaving}
          fullWidth
        />

        <Pressable
          onPress={() => {
            handleSkip();
          }}
          hitSlop={12}
          disabled={isSaving}
          style={{
            marginTop: SPACING.sm,
            marginBottom: SPACING.md,
            alignItems: "center",
            opacity: isSaving ? 0.5 : 1,
          }}
        >
          <Text variant="bodySm" color={colors.textMid} align="center">
            Maybe later
          </Text>
        </Pressable>
      </View>
    </SafeScreen>
  );
}
