import { Text as RNText, TextProps as RNTextProps, TextStyle } from "react-native";

import useTheme from "@/hooks/useTheme";
import { TYPE_SCALE, type TypeVariant } from "@/constants/typography";

interface Props extends RNTextProps {
  variant?: TypeVariant;
  color?: string;
  uppercase?: boolean;
  align?: "left" | "center" | "right";
  numberOfLines?: number;
  style?: RNTextProps["style"];
  children: React.ReactNode;
}

export default function Text({
  variant = "body",
  color,
  uppercase = false,
  align = "left",
  numberOfLines,
  style,
  children,
  ...rest
}: Props) {
  const { colors } = useTheme();
  const resolvedColor = color ?? colors.textHigh;

  const base: TextStyle = {
    ...TYPE_SCALE[variant],
    color: resolvedColor,
    textAlign: align,
  };
  if (uppercase) {
    base.textTransform = "uppercase";
  }

  return (
    <RNText
      numberOfLines={numberOfLines}
      style={[base, style]}
      allowFontScaling
      {...rest}
    >
      {children}
    </RNText>
  );
}
