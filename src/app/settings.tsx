import { useState } from "react";
import { Platform, Pressable, TextInput, View } from "react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";

import SafeScreen from "@/components/layout/SafeScreen";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { RADIUS, SPACING } from "@/constants/spacing";
import { FONTS } from "@/constants/typography";
import { useAuthStore } from "@/stores/authStore";
import { useToastStore } from "@/stores/toastStore";
import { updateProfile } from "@/lib/supabase/profiles";
import { supabase } from "@/lib/supabase/client";

function safeHaptic(impact: () => Promise<unknown>): void {
  if (Platform.OS === "web") return;
  impact().catch(() => {});
}

export default function SettingsScreen() {
  const { colors, mode, setMode } = useTheme();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);

  const [name, setName] = useState(profile?.display_name || "");
  const [isSavingName, setIsSavingName] = useState(false);

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const isEmailAccount = !!user?.email && !profile?.is_anonymous;
  const isAnonymous = profile?.is_anonymous === true;

  const inputStyle = {
    backgroundColor: colors.bgSurface2,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    color: colors.textHigh,
    fontFamily: FONTS.body,
    fontSize: 15,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  };

  const labelStyle = {
    letterSpacing: 1,
    marginBottom: SPACING.xs,
  };

  async function handleSaveName() {
    if (!user?.id || name.trim().length < 1) return;
    setIsSavingName(true);
    const { error } = await updateProfile(user.id, {
      display_name: name.trim(),
    });
    await refreshProfile();
    setIsSavingName(false);
    if (error) {
      useToastStore.getState().show({
        message: "Couldn't save name.",
        type: "error",
      });
      return;
    }
    safeHaptic(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    );
    useToastStore.getState().show({
      message: "Name updated.",
      type: "success",
    });
  }

  async function handleChangePassword() {
    if (newPassword.length < 6) {
      useToastStore.getState().show({
        message: "New password must be at least 6 characters.",
        type: "warning",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      useToastStore.getState().show({
        message: "New passwords don't match.",
        type: "warning",
      });
      return;
    }
    if (!user?.email) return;

    setIsSavingPassword(true);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: oldPassword,
    });
    if (signInError) {
      setIsSavingPassword(false);
      useToastStore.getState().show({
        message: "Current password is incorrect.",
        type: "error",
      });
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });
    setIsSavingPassword(false);

    if (updateError) {
      useToastStore.getState().show({
        message: "Couldn't update password.",
        type: "error",
      });
      return;
    }

    setOldPassword("");
    setNewPassword("");
    setConfirmPassword("");
    safeHaptic(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    );
    useToastStore.getState().show({
      message: "Password updated.",
      type: "success",
    });
  }

  const nameUnchanged = name.trim() === (profile?.display_name || "");
  const canSaveName = name.trim().length > 0 && !nameUnchanged && !isSavingName;
  const canSavePassword =
    oldPassword.length > 0 &&
    newPassword.length >= 6 &&
    confirmPassword.length >= 6 &&
    !isSavingPassword;

  return (
    <SafeScreen
      edges={["top", "bottom"]}
      scrollable
      keyboardAvoiding
      contentContainerStyle={{ paddingHorizontal: SPACING["2xl"] }}
    >
      {/* Header */}
      <View
        style={{
          paddingTop: SPACING.md,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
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
        <Text variant="h2" color={colors.textHigh}>
          Settings
        </Text>
        <View style={{ width: 36, height: 36 }} />
      </View>

      <View style={{ height: SPACING.xl }} />

      {/* Profile section */}
      <Text
        variant="label"
        uppercase
        color={colors.textLow}
        style={labelStyle}
      >
        Your profile
      </Text>
      <View style={{ height: SPACING.sm }} />
      <Card tier={2} style={{ padding: SPACING.lg }}>
        <Text
          variant="micro"
          uppercase
          color={colors.textLow}
          style={{ letterSpacing: 1, marginBottom: SPACING.xs }}
        >
          Display name
        </Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Your name"
          placeholderTextColor={colors.textLow}
          autoCapitalize="words"
          style={inputStyle}
        />
        <View style={{ height: SPACING.md }} />
        <Button
          variant="primary"
          size="md"
          label="Save name"
          onPress={handleSaveName}
          loading={isSavingName}
          disabled={!canSaveName}
          fullWidth
        />
      </Card>

      <View style={{ height: SPACING.xl }} />

      {/* Password section */}
      <Text
        variant="label"
        uppercase
        color={colors.textLow}
        style={labelStyle}
      >
        Password
      </Text>
      <View style={{ height: SPACING.sm }} />

      {isEmailAccount ? (
        <Card tier={2} style={{ padding: SPACING.lg, gap: SPACING.md }}>
          <View>
            <Text
              variant="micro"
              uppercase
              color={colors.textLow}
              style={{ letterSpacing: 1, marginBottom: SPACING.xs }}
            >
              Current password
            </Text>
            <TextInput
              value={oldPassword}
              onChangeText={setOldPassword}
              placeholder="Your current password"
              placeholderTextColor={colors.textLow}
              secureTextEntry
              autoCapitalize="none"
              style={inputStyle}
            />
          </View>
          <View>
            <Text
              variant="micro"
              uppercase
              color={colors.textLow}
              style={{ letterSpacing: 1, marginBottom: SPACING.xs }}
            >
              New password
            </Text>
            <TextInput
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="At least 6 characters"
              placeholderTextColor={colors.textLow}
              secureTextEntry
              autoCapitalize="none"
              style={inputStyle}
            />
          </View>
          <View>
            <Text
              variant="micro"
              uppercase
              color={colors.textLow}
              style={{ letterSpacing: 1, marginBottom: SPACING.xs }}
            >
              Confirm new password
            </Text>
            <TextInput
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter new password"
              placeholderTextColor={colors.textLow}
              secureTextEntry
              autoCapitalize="none"
              style={inputStyle}
            />
          </View>
          <Button
            variant="primary"
            size="md"
            label="Update password"
            onPress={handleChangePassword}
            loading={isSavingPassword}
            disabled={!canSavePassword}
            fullWidth
          />
        </Card>
      ) : (
        <Card tier={2} style={{ padding: SPACING.lg }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              gap: SPACING.md,
            }}
          >
            <Icon name="Info" size="sm" color={colors.textMid} />
            <View style={{ flex: 1 }}>
              {isAnonymous ? (
                <>
                  <Text variant="bodySm" color={colors.textMid}>
                    Add an email to set a password.
                  </Text>
                  <Pressable
                    onPress={() => router.push("/upgrade-account")}
                    hitSlop={8}
                    accessibilityRole="link"
                    accessibilityLabel="Add an email and password"
                    style={{ marginTop: SPACING.xs }}
                  >
                    <Text
                      variant="bodySm"
                      color={colors.accentPrimary}
                      style={{ fontFamily: FONTS.bodySemibold }}
                    >
                      Add email →
                    </Text>
                  </Pressable>
                </>
              ) : (
                <Text variant="bodySm" color={colors.textMid}>
                  Your sign-in is managed by Google.
                </Text>
              )}
            </View>
          </View>
        </Card>
      )}

      <View style={{ height: SPACING.xl }} />

      {/* Appearance section */}
      <Text
        variant="label"
        uppercase
        color={colors.textLow}
        style={labelStyle}
      >
        Appearance
      </Text>
      <View style={{ height: SPACING.sm }} />
      <Card tier={2} style={{ padding: SPACING.lg }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: SPACING.md,
          }}
        >
          <Icon name="Sun" size="sm" color={colors.textMid} />
          <Text variant="body" color={colors.textHigh} style={{ flex: 1 }}>
            Theme
          </Text>
        </View>
        <View
          style={{
            flexDirection: "row",
            gap: SPACING.xs,
            marginTop: SPACING.md,
            backgroundColor: colors.bgSurface2,
            padding: 4,
            borderRadius: RADIUS.lg,
          }}
        >
          {(["system", "light", "dark"] as const).map((m) => {
            const active = mode === m;
            return (
              <Pressable
                key={m}
                onPress={() => {
                  safeHaptic(() =>
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
                  );
                  setMode(m);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Use ${m} theme`}
                style={{
                  flex: 1,
                  paddingVertical: SPACING.sm,
                  borderRadius: RADIUS.md,
                  backgroundColor: active ? colors.bgSurface1 : "transparent",
                  alignItems: "center",
                }}
              >
                <Text
                  variant="caption"
                  color={active ? colors.textHigh : colors.textMid}
                  style={{
                    fontFamily: active ? FONTS.bodySemibold : FONTS.body,
                  }}
                >
                  {m === "system" ? "System" : m === "light" ? "Light" : "Dark"}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text
          variant="caption"
          color={colors.textLow}
          style={{ marginTop: SPACING.sm, paddingHorizontal: SPACING.xs }}
        >
          {mode === "system"
            ? "Follows your device setting."
            : mode === "light"
              ? "Always light."
              : "Always dark."}
        </Text>
      </Card>

      <View style={{ height: SPACING.xl }} />
    </SafeScreen>
  );
}
