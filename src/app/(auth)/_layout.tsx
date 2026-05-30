import { Stack } from "expo-router";

import useTheme from "@/hooks/useTheme";

export default function AuthLayout() {
  const { colors } = useTheme();
  return (
    <Stack
      initialRouteName="index"
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bgBase },
      }}
    />
  );
}
