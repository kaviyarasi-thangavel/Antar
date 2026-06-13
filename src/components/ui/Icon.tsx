import * as LucideIcons from "lucide-react-native";

import useTheme from "@/hooks/useTheme";
import { ICON_SIZE, ICON_STROKE, type IconSize } from "@/constants/icons";

interface Props {
  name: string;
  size?: IconSize;
  color?: string;
  strokeWidth?: number;
  fill?: string;
  accessibilityLabel?: string;
}

export default function Icon({
  name,
  size = "md",
  color,
  strokeWidth = ICON_STROKE,
  fill,
  accessibilityLabel,
}: Props) {
  const { colors } = useTheme();
  const resolvedColor = color ?? colors.textMid;

  // lucide-react-native's module namespace (icons + helpers + types) doesn't
  // structurally overlap a string-indexed record, so bridge through `unknown`
  // (TS's sanctioned escape) into a precisely-typed icon map — not `any`.
  const icons = LucideIcons as unknown as Record<
    string,
    | React.ComponentType<{
        size?: number;
        color?: string;
        strokeWidth?: number;
        fill?: string;
        accessibilityLabel?: string;
      }>
    | undefined
  >;
  const IconComponent = icons[name];

  if (!IconComponent) {
    if (__DEV__) {
      console.warn(`[Icon] Unknown lucide icon name: "${name}"`);
    }
    return null;
  }

  return (
    <IconComponent
      size={ICON_SIZE[size]}
      color={resolvedColor}
      strokeWidth={strokeWidth}
      fill={fill ?? "none"}
      accessibilityLabel={accessibilityLabel}
    />
  );
}
