import { View } from "react-native";

import Skeleton from "@/components/ui/Skeleton";
import { RADIUS, SPACING } from "@/constants/spacing";

export default function CareSkeleton() {
  return (
    <View style={{ paddingHorizontal: SPACING["2xl"], paddingTop: SPACING.md }}>
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Skeleton width={120} height={28} />
        <Skeleton width={36} height={36} radius={18} />
      </View>

      {/* Crisis banner */}
      <View style={{ marginTop: SPACING.xl }}>
        <Skeleton height={90} radius={RADIUS.xl} />
      </View>

      {/* Section label */}
      <View style={{ marginTop: SPACING["2xl"] }}>
        <Skeleton width={160} height={12} />
      </View>

      {/* Helpline rows */}
      <View style={{ marginTop: SPACING.md, gap: SPACING.sm }}>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} height={64} radius={RADIUS.lg} />
        ))}
      </View>

      {/* Section label */}
      <View style={{ marginTop: SPACING["2xl"] }}>
        <Skeleton width={140} height={12} />
      </View>

      {/* Contact rows */}
      <View style={{ marginTop: SPACING.md, gap: SPACING.sm }}>
        {Array.from({ length: 2 }).map((_, i) => (
          <Skeleton key={i} height={64} radius={RADIUS.lg} />
        ))}
      </View>
    </View>
  );
}
