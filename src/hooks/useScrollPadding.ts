import { useSafeAreaInsets } from "react-native-safe-area-context";

import { usePlayerStore } from "@/stores/playerStore";

const TAB_BAR_HEIGHT = 64;
const MINI_PLAYER_HEIGHT = 64;
const EXTRA_GAP = 12;

/**
 * Returns the bottom padding to apply to ScrollView contentContainerStyle
 * so content isn't hidden under the tab bar or mini-player.
 */
export function useScrollPadding(): number {
  const insets = useSafeAreaInsets();
  const isMiniVisible = usePlayerStore((s) => s.isMiniVisible);

  const tabBarOffset = TAB_BAR_HEIGHT + insets.bottom;
  const miniPlayerOffset = isMiniVisible ? MINI_PLAYER_HEIGHT : 0;

  return tabBarOffset + miniPlayerOffset + EXTRA_GAP;
}
