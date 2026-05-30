import { View, type ViewProps, type ViewStyle } from "react-native";

import useTheme from "@/hooks/useTheme";
import { RADIUS } from "@/constants/spacing";

interface Props extends ViewProps {
  tier?: 1 | 2 | 3;
  children: React.ReactNode;
  style?: ViewProps["style"];
}

export default function Card({ tier = 2, children, style, ...rest }: Props) {
  const { colors } = useTheme();

  const tierStyle: Record<1 | 2 | 3, ViewStyle> = {
    1: {
      backgroundColor: colors.bgSurface2,
      padding: 24,
      borderRadius: RADIUS["2xl"],
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    2: {
      backgroundColor: colors.bgSurface1,
      padding: 20,
      borderRadius: RADIUS.xl,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    3: {
      padding: 12,
      borderRadius: RADIUS.lg,
    },
  };

  return (
    <View style={[tierStyle[tier], style]} {...rest}>
      {children}
    </View>
  );
}
