import "../../global.css";

import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { Stack, useRouter, type ErrorBoundaryProps } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import {
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from "@expo-google-fonts/plus-jakarta-sans";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
} from "@expo-google-fonts/inter";

import SplashView from "@/components/SplashView";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Text from "@/components/ui/Text";
import MiniPlayer from "@/components/features/player/MiniPlayer";
import FullscreenPlayer from "@/components/features/player/FullscreenPlayer";
import VideoPlayer from "@/components/features/player/VideoPlayer";
import ConfirmModal from "@/components/ui/ConfirmModal";
import OfflineBanner from "@/components/ui/OfflineBanner";
import ThemeTransitionVeil from "@/components/ui/ThemeTransitionVeil";
import Toast from "@/components/ui/Toast";
import useTheme from "@/hooks/useTheme";
import { useIsOffline } from "@/stores/networkStore";
import { useAuthStore } from "@/stores/authStore";
import { useJournalStore } from "@/stores/journalStore";
import { useMoodStore } from "@/stores/moodStore";
import { useToastStore } from "@/stores/toastStore";
import { useVideoStore } from "@/stores/videoStore";
import { setupAudioSession } from "@/lib/audio/setup";
import { syncJournalQueue, syncMoodQueue } from "@/lib/offline/syncManager";

SplashScreen.preventAutoHideAsync().catch(() => {});

function computeRedirect(
  session: ReturnType<typeof useAuthStore.getState>["session"],
  profile: ReturnType<typeof useAuthStore.getState>["profile"],
): string | null {
  if (!session) return "/(auth)";
  if (!profile) return null; // still loading
  if (profile.onboarded_at) return "/(tabs)";
  if (profile.display_name) return "/(auth)/onboarding";
  return "/(auth)/profile-confirm";
}

export default function RootLayout() {
  const router = useRouter();
  const { colors, resolvedTheme } = useTheme();

  const session = useAuthStore((s) => s.session);
  const profile = useAuthStore((s) => s.profile);
  const userId = useAuthStore((s) => s.user?.id);
  const isInitialized = useAuthStore((s) => s.isInitialized);

  const isOffline = useIsOffline();

  const toastConfig = useToastStore((s) => s.config);
  const dismissToast = useToastStore((s) => s.dismiss);

  const currentVideo = useVideoStore((s) => s.currentVideo);
  const closeVideo = useVideoStore((s) => s.closeVideo);

  const [fontsLoaded] = useFonts({
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });

  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded]);

  useEffect(() => {
    setupAudioSession();
  }, []);

  // Seed both lists from their on-device cache ∪ pending queue as soon as we
  // have a user — independent of connectivity — so opening offline shows the
  // last-known mood/journal lists (including unsynced items) instantly instead
  // of empty. The network fetch / sync drain refreshes over this when online.
  useEffect(() => {
    if (!userId) return;
    void useMoodStore.getState().hydrate();
    void useJournalStore.getState().hydrate();
  }, [userId]);

  // Drain the offline mood + journal queues whenever we're online with a
  // signed-in user. Fires when connectivity returns (false → true) and also on
  // a fresh launch that starts online — covering items logged in a prior
  // session. Each queue has its own single-flight guard in syncManager.
  useEffect(() => {
    if (isOffline || !userId) return;
    syncMoodQueue(userId).then(({ synced }) => {
      if (synced > 0) {
        void useMoodStore.getState().fetchTodayLogs();
      }
    });
    syncJournalQueue(userId).then(({ synced }) => {
      if (synced > 0) {
        void useJournalStore.getState().fetchEntries();
      }
    });
  }, [isOffline, userId]);

  // Imperative redirect on auth-state change. Runs whenever any input
  // to the routing decision changes — login, logout, profile load, splash dismiss.
  useEffect(() => {
    if (!fontsLoaded || !splashDone || !isInitialized) {
      console.log("[_layout] gate", {
        fontsLoaded,
        splashDone,
        isInitialized,
      });
      return;
    }
    if (session && !profile) {
      console.log("[_layout] waiting for profile…");
      return;
    }

    const target = computeRedirect(session, profile);
    console.log("[_layout] redirect →", target, {
      hasSession: !!session,
      hasProfile: !!profile,
      hasName: !!profile?.display_name,
      onboarded: !!profile?.onboarded_at,
    });
    if (target) router.replace(target as never);
  }, [fontsLoaded, splashDone, isInitialized, session, profile, router]);

  const handleSplashComplete = useCallback(() => {
    setSplashDone(true);
  }, []);

  const splashShowing = fontsLoaded && !splashDone;
  const statusBarStyle =
    splashShowing || resolvedTheme === "dark" ? "light" : "dark";

  if (!fontsLoaded) {
    return (
      <>
        <StatusBar style={statusBarStyle} />
        <View style={{ flex: 1, backgroundColor: colors.bgBase }} />
      </>
    );
  }

  if (!splashDone) {
    return (
      <>
        <StatusBar style={statusBarStyle} />
        <SplashView onComplete={handleSplashComplete} />
      </>
    );
  }

  return (
    <>
      <StatusBar style={statusBarStyle} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bgBase },
        }}
      />
      <MiniPlayer />
      <FullscreenPlayer />
      <VideoPlayer recommendation={currentVideo} onClose={closeVideo} />
      <ConfirmModal />
      <Toast config={toastConfig} onDismiss={dismissToast} />
      <OfflineBanner />
      <ThemeTransitionVeil />
    </>
  );
}

// Expo Router renders this automatically when a child route throws during
// render — instead of white-screening the app. Calm and themed (accent teal,
// never red), with a retry that re-mounts the failed route.
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const { colors } = useTheme();
  if (__DEV__) console.warn("[error-boundary]", error);
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bgBase,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 32,
        gap: 16,
      }}
    >
      <Icon name="Leaf" size="2xl" color={colors.accentPrimary} />
      <Text variant="h2" align="center">
        Something needs a moment
      </Text>
      <Text variant="bodyLg" color={colors.textMid} align="center">
        A small hiccup on our end. Let&apos;s try that again.
      </Text>
      <Button label="Try again" onPress={() => void retry()} fullWidth={false} />
    </View>
  );
}
