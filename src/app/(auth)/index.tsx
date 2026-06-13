import { useState } from "react";
import { Pressable, View } from "react-native";
import NetInfo from "@react-native-community/netinfo";

import SafeScreen from "@/components/layout/SafeScreen";
import Button from "@/components/ui/Button";
import CheckNetwork from "@/components/ui/CheckNetwork";
import Icon from "@/components/ui/Icon";
import Input from "@/components/ui/Input";
import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { useIsOffline } from "@/stores/networkStore";
import { FONTS } from "@/constants/typography";
import { RADIUS, SPACING } from "@/constants/spacing";
import {
  getCurrentSession,
  signInAnonymously,
  signInWithEmail,
  signUpWithEmail,
} from "@/lib/supabase/auth";
import { signInWithGoogle } from "@/lib/supabase/googleAuth";
import { FEATURES } from "@/lib/featureFlags";
import { useToastStore } from "@/stores/toastStore";

type Mode = "login" | "signup";

function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) {
    return "Email or password is incorrect. Please try again.";
  }
  if (m.includes("email not confirmed")) {
    return "Please confirm your email first, then sign in.";
  }
  if (m.includes("rate limit") || m.includes("too many")) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  return message;
}

export default function AuthScreen() {
  const { colors } = useTheme();
  const isOffline = useIsOffline();

  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const canSubmit =
    mode === "login"
      ? email.trim().length > 0 && password.length > 0
      : name.trim().length > 0 &&
        email.trim().length > 0 &&
        password.length >= 8;

  const handleSubmit = async () => {
    if (!canSubmit || isSubmitting) return;
    setIsSubmitting(true);
    try {
      if (mode === "login") {
        const { user, error } = await signInWithEmail(email.trim(), password);
        if (error) {
          useToastStore.getState().show({
            message: friendlyAuthError(error.message),
            type: "error",
          });
          return;
        }
        // Supabase returns { user: null, error: null } for non-existent emails
        // (email enumeration protection). Treat that as a failed login.
        if (!user) {
          useToastStore.getState().show({
            message:
              "No account matched those details. Check your email and password, or create an account.",
            type: "error",
          });
          return;
        }
        useToastStore.getState().show({
          message: "Welcome back.",
          type: "welcome",
          duration: 3500,
        });
        // Session listener in authStore fires; root layout handles routing.
      } else {
        const { error } = await signUpWithEmail(email.trim(), password);
        if (error) {
          useToastStore.getState().show({
            message: friendlyAuthError(error.message),
            type: "error",
          });
          return;
        }
        // If email confirmation is required, no session is established yet.
        const session = await getCurrentSession();
        if (!session) {
          useToastStore.getState().show({
            message: "Check your email for a confirmation link.",
            type: "info",
          });
          return;
        }
        useToastStore.getState().show({
          message: "Welcome to Antar.",
          type: "welcome",
          duration: 3500,
        });
        // Otherwise the layout routes to /(auth)/profile-confirm automatically.
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    if (isGoogleLoading || isSubmitting) return;
    setIsGoogleLoading(true);
    const { error } = await signInWithGoogle();
    setIsGoogleLoading(false);
    if (error) {
      useToastStore.getState().show({ message: error, type: "error" });
    }
    // On success, onAuthStateChange in authStore fires and the root
    // layout routes the user — no manual navigation needed here.
  };

  const handleAnonymous = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      console.log("[auth] anonymous start");
      const { error } = await signInAnonymously();
      if (error) {
        useToastStore.getState().show({
          message: error.message || "Couldn't start a guest session.",
          type: "error",
        });
        return;
      }
      // Root layout routes to /(auth)/profile-confirm.
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgot = () => {
    console.log("[auth] forgot pressed");
  };

  return (
    <SafeScreen
      edges={["top", "bottom"]}
      scrollable
      keyboardAvoiding
      bounces={false}
      contentContainerStyle={{ paddingHorizontal: SPACING["2xl"] }}
    >
      <View style={{ paddingTop: SPACING["3xl"], alignItems: "center" }}>
        <Icon name="Leaf" size="xl" color={colors.accentPrimary} />
        <Text variant="h1" align="center" style={{ marginTop: SPACING.lg }}>
          Welcome to Antar
        </Text>
      </View>

      {isOffline ? (
        <CheckNetwork
          title="Let's connect first"
          subtitle="Antar needs internet just once to set up your space within."
          onRetry={() => {
            void NetInfo.refresh();
          }}
        />
      ) : (
      <>
      <View
        style={{
          marginTop: SPACING["2xl"],
          flexDirection: "row",
          height: 44,
          backgroundColor: colors.bgSurface1,
          borderRadius: RADIUS.full,
          padding: 4,
        }}
      >
        <Pressable
          onPress={() => setMode("login")}
          accessibilityRole="tab"
          accessibilityState={{ selected: mode === "login" }}
          accessibilityLabel="Log in tab"
          disabled={isSubmitting}
          style={{
            flex: 1,
            borderRadius: RADIUS.full,
            backgroundColor:
              mode === "login" ? colors.accentPrimary : "transparent",
            alignItems: "center",
            justifyContent: "center",
            opacity: isSubmitting ? 0.5 : 1,
          }}
        >
          <Text
            variant="buttonSm"
            color={mode === "login" ? colors.bgBase : colors.textMid}
          >
            Log in
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setMode("signup")}
          accessibilityRole="tab"
          accessibilityState={{ selected: mode === "signup" }}
          accessibilityLabel="Sign up tab"
          disabled={isSubmitting}
          style={{
            flex: 1,
            borderRadius: RADIUS.full,
            backgroundColor:
              mode === "signup" ? colors.accentPrimary : "transparent",
            alignItems: "center",
            justifyContent: "center",
            opacity: isSubmitting ? 0.5 : 1,
          }}
        >
          <Text
            variant="buttonSm"
            color={mode === "signup" ? colors.bgBase : colors.textMid}
          >
            Sign up
          </Text>
        </Pressable>
      </View>

      <View style={{ marginTop: SPACING.xl, gap: SPACING.lg }}>
        {mode === "signup" ? (
          <Input
            label="Your name"
            value={name}
            onChangeText={setName}
            placeholder="What should we call you?"
            leadingIcon={<Icon name="User" size="md" />}
            autoCapitalize="words"
            autoCorrect={false}
            autoFocus={false}
          />
        ) : null}

        <Input
          label="Email address"
          value={email}
          onChangeText={setEmail}
          placeholder="name@example.com"
          leadingIcon={<Icon name="Mail" size="md" />}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus={mode === "login"}
        />

        <Input
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="Your password"
          leadingIcon={<Icon name="Lock" size="md" />}
          trailingIcon={
            <Icon name={showPassword ? "EyeOff" : "Eye"} size="md" />
          }
          trailingIconOnPress={() => setShowPassword((v) => !v)}
          trailingIconAccessibilityLabel={
            showPassword ? "Hide password" : "Show password"
          }
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus={false}
          trailingAction={
            mode === "login"
              ? { label: "Forgot?", onPress: handleForgot }
              : undefined
          }
          helperText={
            mode === "signup"
              ? "8+ characters, mix of letters and numbers"
              : undefined
          }
        />
      </View>

      <View style={{ marginTop: SPACING.lg }}>
        <Button
          variant="primary"
          size="md"
          label={mode === "login" ? "Log in" : "Create account"}
          onPress={() => {
            handleSubmit();
          }}
          disabled={!canSubmit || isSubmitting || isGoogleLoading}
          loading={isSubmitting}
          fullWidth
        />
      </View>

      {FEATURES.googleSignIn ? (
        <>
          <View
            style={{
              marginTop: SPACING.md,
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.md,
            }}
          >
            <View
              style={{ flex: 1, height: 1, backgroundColor: colors.borderSubtle }}
            />
            <Text variant="micro" color={colors.textLow} uppercase>
              OR
            </Text>
            <View
              style={{ flex: 1, height: 1, backgroundColor: colors.borderSubtle }}
            />
          </View>

          <View style={{ marginTop: SPACING.md }}>
            <Button
              variant="secondary"
              size="md"
              label="Continue with Google"
              onPress={handleGoogle}
              loading={isGoogleLoading}
              disabled={isSubmitting || isGoogleLoading}
              fullWidth
              leadingIcon={
                <View
                  style={{
                    width: 20,
                    height: 20,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text
                    style={{
                      fontFamily: FONTS.display,
                      fontSize: 20,
                      lineHeight: 24,
                      fontWeight: "700",
                      color: colors.textHigh,
                    }}
                  >
                    G
                  </Text>
                </View>
              }
            />
          </View>
        </>
      ) : null}

      <Pressable
        onPress={() => {
          handleAnonymous();
        }}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        accessibilityRole="link"
        accessibilityLabel="Continue without signing up"
        disabled={isSubmitting}
        style={{
          marginTop: SPACING.lg,
          marginBottom: SPACING.xl,
          alignItems: "center",
          opacity: isSubmitting ? 0.5 : 1,
        }}
      >
        <Text variant="bodySm" color={colors.textMid}>
          Continue{" "}
          <Text variant="bodySm" color={colors.accentPrimary}>
            without signing up
          </Text>
        </Text>
      </Pressable>
      </>
      )}
    </SafeScreen>
  );
}
