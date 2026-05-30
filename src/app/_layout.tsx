import "../../global.css";

import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { Stack, useRouter } from "expo-router";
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
import MiniPlayer from "@/components/features/player/MiniPlayer";
import FullscreenPlayer from "@/components/features/player/FullscreenPlayer";
import VideoPlayer from "@/components/features/player/VideoPlayer";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Toast from "@/components/ui/Toast";
import useTheme from "@/hooks/useTheme";
import { useAuthStore } from "@/stores/authStore";
import { useToastStore } from "@/stores/toastStore";
import { useVideoStore } from "@/stores/videoStore";
import { setupAudioSession } from "@/lib/audio/setup";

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
  const isInitialized = useAuthStore((s) => s.isInitialized);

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
    </>
  );
}
