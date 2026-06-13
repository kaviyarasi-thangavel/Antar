import NetInfo, { type NetInfoState } from "@react-native-community/netinfo";
import { create } from "zustand";

interface NetworkState {
  // null = unknown, i.e. before the first NetInfo read resolves. Seeded null
  // (not an optimistic `true`) so gate screens don't flash online content
  // before we actually know — see useIsOffline below.
  isConnected: boolean | null;
  isInternetReachable: boolean | null;
  // Number of CheckNetwork gates currently mounted on the *focused* screen.
  // When >0, OfflineBanner suppresses itself — the gate already says "offline",
  // so the slim banner would be redundant. Maintained by CheckNetwork via
  // acquire/release; focus-scoped so blurred (but still-mounted) tab screens
  // don't keep the banner suppressed elsewhere.
  gateCount: number;
  acquireGate: () => void;
  releaseGate: () => void;
}

export const useNetworkStore = create<NetworkState>((set) => ({
  isConnected: null,
  isInternetReachable: null,
  gateCount: 0,
  acquireGate: () => set((s) => ({ gateCount: s.gateCount + 1 })),
  releaseGate: () => set((s) => ({ gateCount: Math.max(0, s.gateCount - 1) })),
}));

function apply(state: NetInfoState) {
  useNetworkStore.setState({
    isConnected: state.isConnected ?? false,
    // isInternetReachable is null while NetInfo is still probing — fall back to
    // the interface state so we don't report a false "offline" mid-probe.
    isInternetReachable: state.isInternetReachable ?? state.isConnected ?? false,
  });
}

// ONE NetInfo subscription for the whole app, established at module load and
// kept for the app's lifetime (same pattern as the auth listener). Every
// consumer reads store state through the selectors below — no component opens
// its own NetInfo subscription, so they can never disagree mid-transition.
NetInfo.fetch().then(apply);
NetInfo.addEventListener(apply);

// ---- The single, deliberate definition of "offline" ----

/**
 * For gates and the mood write path. Only a confirmed online interface counts
 * as online, so the unknown/cold-launch window is treated as offline: gates
 * show immediately (no online-content flash) and the write path queues rather
 * than attempting a doomed blocking insert. Reachable-but-flaky links stay
 * "online" here so users aren't locked out of writing.
 */
export const useIsOffline = (): boolean =>
  useNetworkStore((s) => !s.isConnected);

/**
 * For the OfflineBanner only. Also surfaces a reachable-but-dead link (an
 * active interface with no real internet). Never used to block writes/gates.
 */
export const useIsUnreliable = (): boolean =>
  useNetworkStore((s) => !s.isConnected || !s.isInternetReachable);

/**
 * True while at least one CheckNetwork gate is mounted on the focused screen.
 * OfflineBanner reads this to avoid stacking on top of a full gate.
 */
export const useGateActive = (): boolean =>
  useNetworkStore((s) => s.gateCount > 0);
