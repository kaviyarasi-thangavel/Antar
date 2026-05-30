// DEPRECATED: Use useTheme() hook instead. This export only returns dark theme colors
// and should not be used in new components.
import { DARK_PALETTE, type PaletteColor } from "@/constants/themes";

export const colors = DARK_PALETTE;
export type ColorToken = PaletteColor;
