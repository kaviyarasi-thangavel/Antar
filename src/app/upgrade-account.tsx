import { useState } from "react";
import { Platform, Pressable, TextInput, View } from "react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";

import SafeScreen from "@/components/layout/SafeScreen";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { RADIUS, SPACING } from "@/constants/spacing";
import { FONTS } from "@/constants/typography";
import { useAuthStore } from "@/stores/authStore";
import { useToastStore } from "@/stores/toastStore";
import { linkEmailToAccount } from "@/lib/supabase/auth";
import { linkGoogleToAccount } from "@/lib/supabase/googleAuth";
import { FEATURES } from "@/lib/featureFlags";
import { updateProfile } from "@/lib/supabase/profiles";

function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  if (h.length !== 6) return hex;
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function safeHaptic(impact: () => Promise<unknown>): void {
  if (Platform.OS === "web") return;
  impact().catch(() => {});
}

interface FormErrors {
  email?: string;
  password?: string;
  confirm?: string;
}

export default function UpgradeAccountScreen() {
  const { colors } = useTheme();
  const user = useAuthStore((s) => s.user);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLinking, setIsGoogleLinking] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  async function handleGoogleLink() {
    if (!user?.id || isGoogleLinking || isSubmitting) return;
    setIsGoogleLinking(true);
    const { error } = await linkGoogleToAccount();
    setIsGoogleLinking(false);
    if (error) {
      useToastStore.getState().show({ message: error, type: "error" });
      return;
    }
    await updateProfile(user.id, { is_anonymous: false });
    await refreshProfile();
    safeHaptic(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    );
    useToastStore.getState().show({
      message: "Your account is saved with Google.",
      type: "success",
    });
    router.back();
  }

  function validate(): boolean {
    const newErrors: FormErrors = {};
    const emailTrim = email.trim().toLowerCase();

    if (!emailTrim || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      newErrors.email = "Enter a valid email address.";
    }
    if (password.length < 6) {
      newErrors.password = "Password must be at least 6 characters.";
    }
    if (password !== confirmPassword) {
      newErrors.confirm = "Passwords don't match.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit() {
    if (!validate() || !user?.id) return;

    setIsSubmitting(true);

    const { error, needsConfirmation } = await linkEmailToAccount(
      email,
      password,
    );

    if (error) {
      setIsSubmitting(false);
      const msg = error.message.toLowerCase();
      if (
        msg.includes("already") ||
        msg.includes("registered") ||
        msg.includes("exists") ||
        msg.includes("taken") ||
        error.status === 422
      ) {
        setErrors({
          email: "This email is already in use. Try signing in instead.",
        });
      } else if (msg.includes("rate") || error.status === 429) {
        useToastStore.getState().show({
          message: "Too many attempts. Please wait a moment.",
          type: "warning",
        });
      } else {
        useToastStore.getState().show({
          message: "Couldn't save your account. Please try again.",
          type: "error",
        });
      }
      return;
    }

    await updateProfile(user.id, { is_anonymous: false });
    await refreshProfile();

    setIsSubmitting(false);

    safeHaptic(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    );

    if (needsConfirmation) {
      useToastStore.getState().show({
        message: "Almost there — check your email to confirm.",
        type: "info",
      });
    } else {
      useToastStore.getState().show({
        message: "Your account is saved. Welcome to Antar.",
        type: "success",
      });
    }

    router.back();
  }

  const inputBaseStyle = {
    backgroundColor: colors.bgSurface2,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    color: colors.textHigh,
    fontFamily: FONTS.body,
    fontSize: 15,
    borderWidth: 1,
  };

  return (
    <SafeScreen edges={["top", "bottom"]} scrollable keyboardAvoiding>
      <View style={{ paddingHorizontal: SPACING["2xl"] }}>
        {/* Header */}
        <View
          style={{
            paddingTop: SPACING.md,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={{
              width: 36,
              height: 36,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="ChevronLeft" size="lg" color={colors.textHigh} />
          </Pressable>
        </View>

        <View style={{ height: SPACING.xl }} />

        {/* Hero */}
        <View style={{ alignItems: "flex-start" }}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: hexToRgba(colors.accentPrimary, 0.1),
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="ShieldCheck" size="xl" color={colors.accentPrimary} />
          </View>
        </View>

        <View style={{ height: SPACING.lg }} />

        <Text variant="h1" color={colors.textHigh}>
          Save your space.
        </Text>
        <Text
          variant="bodyLg"
          color={colors.textMid}
          style={{ marginTop: SPACING.sm }}
        >
          Add an email and password so you can come back to Antar on any
          device. Everything you've saved stays exactly where it is.
        </Text>

        <View style={{ height: SPACING["2xl"] }} />

        {FEATURES.googleSignIn ? (
          <>
            {/* Google */}
            <Pressable
              onPress={handleGoogleLink}
              disabled={isGoogleLinking || isSubmitting}
              accessibilityRole="button"
              accessibilityLabel="Continue with Google"
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: SPACING.sm,
                paddingVertical: SPACING.md,
                borderRadius: RADIUS.lg,
                borderWidth: 1,
                borderColor: colors.borderSubtle,
                backgroundColor: colors.bgSurface1,
                opacity: isGoogleLinking ? 0.6 : 1,
              }}
            >
              <Icon name="Chrome" size="sm" color={colors.textHigh} />
              <Text variant="bodyEmphasis" color={colors.textHigh}>
                {isGoogleLinking ? "Connecting..." : "Continue with Google"}
              </Text>
            </Pressable>

            {/* "or use email" divider */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: SPACING.md,
                marginVertical: SPACING.lg,
              }}
            >
              <View
                style={{
                  flex: 1,
                  height: 1,
                  backgroundColor: colors.borderSubtle,
                }}
              />
              <Text variant="caption" color={colors.textLow}>
                or use email
              </Text>
              <View
                style={{
                  flex: 1,
                  height: 1,
                  backgroundColor: colors.borderSubtle,
                }}
              />
            </View>
          </>
        ) : null}

        {/* Email */}
        <View>
          <Text
            variant="label"
            uppercase
            color={colors.textLow}
            style={{ letterSpacing: 1, marginBottom: SPACING.xs }}
          >
            Email
          </Text>
          <TextInput
            value={email}
            onChangeText={(t) => {
              setEmail(t);
              setErrors((e) => ({ ...e, email: undefined }));
            }}
            placeholder="you@example.com"
            placeholderTextColor={colors.textLow}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            style={[
              inputBaseStyle,
              {
                borderColor: errors.email
                  ? colors.danger
                  : colors.borderSubtle,
              },
            ]}
          />
          {errors.email ? (
            <Text
              variant="caption"
              color={colors.danger}
              style={{ marginTop: 4 }}
            >
              {errors.email}
            </Text>
          ) : null}
        </View>

        <View style={{ height: SPACING.md }} />

        {/* Password */}
        <View>
          <Text
            variant="label"
            uppercase
            color={colors.textLow}
            style={{ letterSpacing: 1, marginBottom: SPACING.xs }}
          >
            Password
          </Text>
          <TextInput
            value={password}
            onChangeText={(t) => {
              setPassword(t);
              setErrors((e) => ({ ...e, password: undefined }));
            }}
            placeholder="At least 6 characters"
            placeholderTextColor={colors.textLow}
            secureTextEntry
            autoCapitalize="none"
            style={[
              inputBaseStyle,
              {
                borderColor: errors.password
                  ? colors.danger
                  : colors.borderSubtle,
              },
            ]}
          />
          {errors.password ? (
            <Text
              variant="caption"
              color={colors.danger}
              style={{ marginTop: 4 }}
            >
              {errors.password}
            </Text>
          ) : null}
        </View>

        <View style={{ height: SPACING.md }} />

        {/* Confirm password */}
        <View>
          <Text
            variant="label"
            uppercase
            color={colors.textLow}
            style={{ letterSpacing: 1, marginBottom: SPACING.xs }}
          >
            Confirm password
          </Text>
          <TextInput
            value={confirmPassword}
            onChangeText={(t) => {
              setConfirmPassword(t);
              setErrors((e) => ({ ...e, confirm: undefined }));
            }}
            placeholder="Re-enter your password"
            placeholderTextColor={colors.textLow}
            secureTextEntry
            autoCapitalize="none"
            style={[
              inputBaseStyle,
              {
                borderColor: errors.confirm
                  ? colors.danger
                  : colors.borderSubtle,
              },
            ]}
          />
          {errors.confirm ? (
            <Text
              variant="caption"
              color={colors.danger}
              style={{ marginTop: 4 }}
            >
              {errors.confirm}
            </Text>
          ) : null}
        </View>

        <View style={{ height: SPACING.xl }} />

        <Button
          variant="primary"
          size="md"
          label="Save my account"
          onPress={handleSubmit}
          loading={isSubmitting}
          disabled={isSubmitting || isGoogleLinking}
          fullWidth
        />

        <View style={{ height: SPACING.md }} />

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: SPACING.xs,
          }}
        >
          <Icon name="Lock" size="xs" color={colors.textLow} />
          <Text variant="caption" color={colors.textLow}>
            Your data stays private and tied to you.
          </Text>
        </View>

        <View style={{ height: SPACING.xl }} />
      </View>
    </SafeScreen>
  );
}
