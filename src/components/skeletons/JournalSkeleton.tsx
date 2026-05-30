import { View } from "react-native";

import Skeleton from "@/components/ui/Skeleton";
import { RADIUS, SPACING } from "@/constants/spacing";

export default function JournalSkeleton() {
  return (
    <View style={{ paddingHorizontal: SPACING["2xl"], paddingTop: SPACING.lg }}>
      {/* Reflection prompt card */}
      <Skeleton height={120} radius={RADIUS.xl} />

      {/* Mood pill row */}
      <View style={{ marginTop: SPACING.xl }}>
        <Skeleton width={140} height={12} />
        <View
          style={{
            flexDirection: "row",
            gap: SPACING.sm,
            marginTop: SPACING.sm,
          }}
        >
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} width={80} height={36} radius={RADIUS.full} />
          ))}
        </View>
      </View>

      {/* Editor card */}
      <View style={{ marginTop: SPACING.xl }}>
        <Skeleton height={140} radius={RADIUS.xl} />
      </View>

      {/* Reflections log */}
      <View style={{ marginTop: SPACING["3xl"], gap: SPACING.sm }}>
        <Skeleton width={140} height={12} />
        <View style={{ height: SPACING.sm }} />
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} height={72} radius={RADIUS.xl} />
        ))}
      </View>
    </View>
  );
}
