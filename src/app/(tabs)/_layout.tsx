import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Icon from "@/components/ui/Icon";
import useTheme from "@/hooks/useTheme";
import { FONTS } from "@/constants/typography";

export default function TabsLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // The tab scene container otherwise defaults to the navigator's light
        // theme background → a white flash when switching tabs. Pin it dark.
        sceneStyle: { backgroundColor: colors.bgBase },
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.accentPrimary,
        tabBarInactiveTintColor: colors.textMid,
        tabBarStyle: {
          backgroundColor: colors.bgBase,
          borderTopWidth: 1,
          borderTopColor: colors.borderSubtle,
          height: 64 + insets.bottom,
          paddingTop: 8,
          paddingBottom: insets.bottom + 6,
        },
        tabBarLabelStyle: {
          fontFamily: FONTS.bodyMedium,
          fontSize: 11,
          marginTop: 2,
        },
        tabBarItemStyle: {
          paddingVertical: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ focused }) => (
            <Icon
              name="Home"
              size="lg"
              color={focused ? colors.accentPrimary : colors.textMid}
              fill={focused ? colors.accentPrimary : undefined}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: "Anchor",
          tabBarIcon: ({ focused }) => (
            <Icon
              name="Sparkles"
              size="lg"
              color={focused ? colors.accentPrimary : colors.textMid}
              fill={focused ? colors.accentPrimary : undefined}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="journal"
        options={{
          title: "Journal",
          tabBarIcon: ({ focused }) => (
            <Icon
              name="BookOpen"
              size="lg"
              color={focused ? colors.accentPrimary : colors.textMid}
              fill={focused ? colors.accentPrimary : undefined}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ focused }) => (
            <Icon
              name="User"
              size="lg"
              color={focused ? colors.accentPrimary : colors.textMid}
              fill={focused ? colors.accentPrimary : undefined}
            />
          ),
        }}
      />
    </Tabs>
  );
}
