import { View } from "react-native";

import Skeleton from "@/components/ui/Skeleton";
import { RADIUS, SPACING } from "@/constants/spacing";

export default function ChatSkeleton() {
  return (
    <View style={{ paddingHorizontal: SPACING["2xl"], paddingTop: SPACING.lg }}>
      {/* Anchor bubble — left */}
      <View style={{ width: "70%", marginTop: SPACING.md }}>
        <Skeleton height={50} radius={RADIUS.xl} />
      </View>

      {/* You bubble — right */}
      <View
        style={{
          width: "50%",
          alignSelf: "flex-end",
          marginTop: SPACING.md,
        }}
      >
        <Skeleton height={40} radius={RADIUS.xl} />
      </View>

      {/* Anchor bubble — left */}
      <View style={{ width: "65%", marginTop: SPACING.md }}>
        <Skeleton height={60} radius={RADIUS.xl} />
      </View>

      {/* You bubble — right */}
      <View
        style={{
          width: "45%",
          alignSelf: "flex-end",
          marginTop: SPACING.md,
        }}
      >
        <Skeleton height={36} radius={RADIUS.xl} />
      </View>

      {/* Anchor bubble — left */}
      <View style={{ width: "72%", marginTop: SPACING.md }}>
        <Skeleton height={54} radius={RADIUS.xl} />
      </View>
    </View>
  );
}
