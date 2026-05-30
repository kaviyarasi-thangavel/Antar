import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";

import Icon from "@/components/ui/Icon";
import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { RADIUS, SPACING } from "@/constants/spacing";
import { MOODS, type MoodId } from "@/constants/moods";
import {
  getMoodAnalytics,
  type AnalyticsPeriod,
  type MoodAnalytics,
} from "@/lib/supabase/stats";
import { supabase } from "@/lib/supabase/client";
import type { MoodLog } from "@/lib/supabase/moods";
import { useAuthStore } from "@/stores/authStore";

const PERIODS: { key: AnalyticsPeriod; label: string }[] = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
];

function computePeriodStart(period: AnalyticsPeriod): Date {
  const now = new Date();
  const start = new Date();
  if (period === "day") {
    start.setHours(0, 0, 0, 0);
  } else if (period === "week") {
    start.setDate(now.getDate() - 7);
  } else {
    start.setDate(now.getDate() - 30);
  }
  return start;
}

function formatLogTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  let h = d.getHours();
  const m = d.getMinutes();
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  const time = `${h}:${m.toString().padStart(2, "0")} ${ampm}`;
  if (sameDay) return `Today ${time}`;
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return `${months[d.getMonth()]} ${d.getDate()}, ${time}`;
}

export default function MoodChart() {
  const { colors } = useTheme();
  const userId = useAuthStore((s) => s.user?.id);
  const [period, setPeriod] = useState<AnalyticsPeriod>("week");
  const [analytics, setAnalytics] = useState<MoodAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMood, setSelectedMood] = useState<MoodId | null>(null);
  const [selectedLogs, setSelectedLogs] = useState<MoodLog[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      const { analytics: result } = await getMoodAnalytics(userId, period);
      setAnalytics(result);
    } finally {
      setIsLoading(false);
    }
  }, [userId, period]);

  useEffect(() => {
    load();
  }, [load]);

  // Period change invalidates the drill-down (different time window, different logs).
  useEffect(() => {
    setSelectedMood(null);
    setSelectedLogs([]);
  }, [period]);

  async function handleMoodTap(moodId: MoodId) {
    if (!userId) return;
    if (selectedMood === moodId) {
      setSelectedMood(null);
      setSelectedLogs([]);
      return;
    }
    setSelectedMood(moodId);
    setIsLoadingLogs(true);
    setSelectedLogs([]);
    try {
      const start = computePeriodStart(period);
      const { data, error } = await supabase
        .from("mood_logs")
        .select("*")
        .eq("user_id", userId)
        .eq("mood_id", moodId)
        .gte("created_at", start.toISOString())
        .order("created_at", { ascending: false });
      if (error) console.warn("[mood-chart] drill-down failed", error);
      setSelectedLogs((data as MoodLog[]) ?? []);
    } finally {
      setIsLoadingLogs(false);
    }
  }

  const maxCount =
    analytics?.distribution.reduce((m, d) => Math.max(m, d.count), 0) || 1;

  const topMoodConfig = analytics?.topMood
    ? MOODS.find((m) => m.id === analytics.topMood)
    : null;

  const selectedMoodConfig = selectedMood
    ? MOODS.find((m) => m.id === selectedMood)
    : null;

  return (
    <View style={{ gap: SPACING.md }}>
      {/* Period filter pills */}
      <View style={{ flexDirection: "row", gap: SPACING.sm }}>
        {PERIODS.map((p) => {
          const active = period === p.key;
          return (
            <Pressable
              key={p.key}
              onPress={() => setPeriod(p.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`Show ${p.label.toLowerCase()} analytics`}
              style={{
                paddingHorizontal: SPACING.lg,
                paddingVertical: SPACING.xs + 2,
                borderRadius: RADIUS.full,
                backgroundColor: active
                  ? colors.accentPrimary
                  : colors.bgSurface2,
              }}
            >
              <Text
                variant="caption"
                color={active ? colors.bgBase : colors.textMid}
              >
                {p.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Chart card */}
      <View
        style={{
          backgroundColor: colors.bgSurface1,
          borderRadius: RADIUS.xl,
          borderWidth: 1,
          borderColor: colors.borderSubtle,
          padding: SPACING.lg,
          minHeight: 200,
          justifyContent: "center",
        }}
      >
        {isLoading ? (
          <ActivityIndicator color={colors.accentPrimary} />
        ) : !analytics || analytics.totalCheckIns === 0 ? (
          <View
            style={{
              alignItems: "center",
              gap: SPACING.sm,
              paddingVertical: SPACING.lg,
            }}
          >
            <Icon name="BarChart3" size="xl" color={colors.textLow} />
            <Text variant="bodyEmphasis" color={colors.textMid} align="center">
              No check-ins yet
            </Text>
            <Text variant="caption" color={colors.textLow} align="center">
              {period === "day"
                ? "Log a mood today to see it here."
                : period === "week"
                  ? "Check in over the week to see your patterns."
                  : "Check in over the month to see your patterns."}
            </Text>
          </View>
        ) : (
          <View style={{ gap: SPACING.md }}>
            {analytics.distribution.map((d) => {
              const mood = MOODS.find((m) => m.id === d.moodId);
              if (!mood) return null;
              const moodColor = colors[mood.colorKey];
              const pct = (d.count / maxCount) * 100;
              const isSelected = selectedMood === d.moodId;
              return (
                <Pressable
                  key={d.moodId}
                  onPress={() => handleMoodTap(d.moodId)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${mood.label}, ${d.count} check-in${d.count !== 1 ? "s" : ""}. Tap to see them.`}
                  style={{
                    gap: SPACING.xs,
                    borderRadius: RADIUS.md,
                    padding: SPACING.xs,
                    margin: -SPACING.xs,
                    backgroundColor: isSelected
                      ? colors.bgSurface2
                      : "transparent",
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: SPACING.sm,
                    }}
                  >
                    <Icon name={mood.iconName} size="xs" color={moodColor} />
                    <Text
                      variant="caption"
                      color={colors.textHigh}
                      style={{ flex: 1 }}
                    >
                      {mood.label}
                    </Text>
                    <Text variant="caption" color={colors.textMid}>
                      {d.count}
                    </Text>
                  </View>
                  <View
                    style={{
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: colors.bgSurface2,
                      overflow: "hidden",
                    }}
                  >
                    <View
                      style={{
                        width: `${pct}%`,
                        height: "100%",
                        backgroundColor: moodColor,
                        borderRadius: 4,
                      }}
                    />
                  </View>
                </Pressable>
              );
            })}

            {/* Drill-down: check-ins for the tapped mood */}
            {selectedMood && selectedMoodConfig ? (
              <View
                style={{
                  marginTop: SPACING.sm,
                  paddingTop: SPACING.md,
                  borderTopWidth: 1,
                  borderTopColor: colors.borderSubtle,
                  gap: SPACING.sm,
                }}
              >
                <Text
                  variant="micro"
                  uppercase
                  color={colors.textLow}
                  style={{ letterSpacing: 1 }}
                >
                  {selectedMoodConfig.label} check-ins
                </Text>
                {isLoadingLogs ? (
                  <ActivityIndicator
                    color={colors.accentPrimary}
                    size="small"
                  />
                ) : selectedLogs.length === 0 ? (
                  <Text variant="caption" color={colors.textLow}>
                    No matching check-ins.
                  </Text>
                ) : (
                  selectedLogs.map((log) => (
                    <View
                      key={log.id}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: SPACING.sm,
                        paddingVertical: SPACING.xs,
                      }}
                    >
                      <Text
                        variant="caption"
                        color={colors.textMid}
                        style={{ minWidth: 96 }}
                      >
                        {formatLogTime(log.created_at)}
                      </Text>
                      <Text
                        variant="caption"
                        color={
                          log.note ? colors.textHigh : colors.textLow
                        }
                        style={{
                          flex: 1,
                          fontStyle: log.note ? "italic" : "normal",
                        }}
                        numberOfLines={1}
                      >
                        {log.note || "—"}
                      </Text>
                    </View>
                  ))
                )}
              </View>
            ) : null}

            {/* Summary — hidden while drill-down is open to keep the card focused */}
            {!selectedMood && topMoodConfig ? (
              <View
                style={{
                  marginTop: SPACING.sm,
                  paddingTop: SPACING.md,
                  borderTopWidth: 1,
                  borderTopColor: colors.borderSubtle,
                  flexDirection: "row",
                  justifyContent: "center",
                  flexWrap: "wrap",
                }}
              >
                <Text variant="caption" color={colors.textMid}>
                  Most felt:{" "}
                </Text>
                <Text variant="caption" color={colors.textHigh}>
                  {topMoodConfig.label}
                </Text>
                <Text variant="caption" color={colors.textMid}>
                  {" · "}
                  {analytics.totalCheckIns} check-in
                  {analytics.totalCheckIns !== 1 ? "s" : ""}
                </Text>
              </View>
            ) : null}
          </View>
        )}
      </View>
    </View>
  );
}
