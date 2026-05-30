import { View } from "react-native";

import Skeleton from "@/components/ui/Skeleton";
import { RADIUS, SPACING } from "@/constants/spacing";

export default function ProfileSkeleton() {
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
        <Skeleton width={100} height={28} />
        <Skeleton width={36} height={36} radius={18} />
      </View>

      {/* Identity block */}
      <View style={{ alignItems: "center", marginTop: SPACING.xl }}>
        <Skeleton width={110} height={110} radius={55} />
        <View style={{ height: SPACING.md }} />
        <Skeleton width={160} height={24} />
        <View style={{ height: SPACING.xs }} />
        <Skeleton width={200} height={14} />
      </View>

      {/* Stats grid */}
      <View style={{ marginTop: SPACING["2xl"] }}>
        <Skeleton width={120} height={12} />
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: SPACING.md,
            marginTop: SPACING.md,
          }}
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <View key={i} style={{ width: "48%" }}>
              <Skeleton height={90} radius={RADIUS.xl} />
            </View>
          ))}
        </View>
      </View>

      {/* Action rows */}
      <View style={{ marginTop: SPACING["2xl"], gap: SPACING.sm }}>
        <Skeleton height={56} radius={RADIUS.lg} />
        <Skeleton height={56} radius={RADIUS.lg} />
      </View>
    </View>
  );
}
