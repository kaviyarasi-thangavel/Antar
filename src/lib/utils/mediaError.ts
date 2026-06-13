import { useNetworkStore } from "@/stores/networkStore";

export type MediaErrorKind = "network" | "unavailable";

/**
 * Classify a media failure. The PRIMARY (and only user-facing) signal is
 * connectivity: offline → the network is at fault; online → the media itself
 * failed (bad / removed / unsupported). The thrown error's message is
 * unreliable across platforms — expo-av's createAsync rejects with a plain
 * Error whose message varies by OS and rarely contains a usable code (see
 * audit) — so it is used ONLY as a dev-log hint, never for the branch.
 *
 * Consequence the spec calls out: a load timeout while online classifies as
 * "unavailable" (the track didn't load); the same timeout while offline is
 * "network".
 */
export function classifyMediaError(
  error: unknown,
  isOffline: boolean,
): MediaErrorKind {
  if (__DEV__ && error != null) {
    const hint = error instanceof Error ? error.message : String(error);
    if (hint) console.log("[media-error]", { isOffline, hint });
  }
  return isOffline ? "network" : "unavailable";
}

/**
 * Non-reactive read of offline state, for use inside stores / callbacks where
 * the useIsOffline hook can't run. Mirrors the hook's definition (!isConnected).
 */
export function isOfflineNow(): boolean {
  return !useNetworkStore.getState().isConnected;
}
