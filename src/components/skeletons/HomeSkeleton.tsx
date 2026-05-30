import { View } from "react-native";

import Skeleton from "@/components/ui/Skeleton";
import { RADIUS, SPACING } from "@/constants/spacing";

export default function HomeSkeleton() {
  return (
    <View style={{ paddingHorizontal: SPACING["2xl"], paddingTop: SPACING.md }}>
      {/* Branding row */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Skeleton width={90} height={20} />
        <Skeleton width={36} height={36} radius={18} />
      </View>

      {/* Greeting */}
      <View style={{ marginTop: SPACING.lg }}>
        <Skeleton width={220} height={28} />
        <View style={{ height: SPACING.xs }} />
        <Skeleton width={140} height={14} />
      </View>

      {/* Mood grid */}
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: SPACING.md,
          marginTop: SPACING.xl,
        }}
      >
        {Array.from({ length: 6 }).map((_, i) => (
          <View key={i} style={{ width: "30%" }}>
            <Skeleton height={72} radius={RADIUS.lg} />
          </View>
        ))}
      </View>

      {/* Today's reflection card */}
      <View style={{ marginTop: SPACING.xl }}>
        <Skeleton width={140} height={12} />
        <View style={{ height: SPACING.sm }} />
        <Skeleton height={90} radius={RADIUS["2xl"]} />
      </View>

      {/* Quick actions */}
      <View style={{ marginTop: SPACING.xl }}>
        <Skeleton width={100} height={12} />
        <View
          style={{
            flexDirection: "row",
            gap: SPACING.sm,
            marginTop: SPACING.md,
          }}
        >
          <View style={{ flex: 1 }}>
            <Skeleton height={100} radius={RADIUS.xl} />
          </View>
          <View style={{ flex: 1 }}>
            <Skeleton height={100} radius={RADIUS.xl} />
          </View>
          <View style={{ flex: 1 }}>
            <Skeleton height={100} radius={RADIUS.xl} />
          </View>
        </View>
      </View>

      {/* For your day — audio rows */}
      <View style={{ marginTop: SPACING.xl, gap: SPACING.sm }}>
        <Skeleton width={120} height={12} />
        <View style={{ height: SPACING.sm }} />
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} height={72} radius={RADIUS.lg} />
        ))}
      </View>
    </View>
  );
}
