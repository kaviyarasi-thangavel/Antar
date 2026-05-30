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

  const IconComponent = (LucideIcons as Record<string, React.ComponentType<unknown>>)[name] as
    | React.ComponentType<{
        size?: number;
        color?: string;
        strokeWidth?: number;
        fill?: string;
        accessibilityLabel?: string;
      }>
    | undefined;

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
