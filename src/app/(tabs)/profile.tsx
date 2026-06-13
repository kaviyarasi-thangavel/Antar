import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";

import SafeScreen from "@/components/layout/SafeScreen";
import ProfileSkeleton from "@/components/skeletons/ProfileSkeleton";
import ActionSheet from "@/components/ui/ActionSheet";
import Skeleton from "@/components/ui/Skeleton";
import MoodChart from "@/components/features/profile/MoodChart";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import AnimatedPressable from "@/components/ui/Pressable";
import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { useScrollPadding } from "@/hooks/useScrollPadding";
import { RADIUS, SPACING } from "@/constants/spacing";
import { FONTS } from "@/constants/typography";
import { useAuthStore } from "@/stores/authStore";
import { useConfirmStore } from "@/stores/confirmStore";
import { useToastStore } from "@/stores/toastStore";
import { signOut } from "@/lib/supabase/auth";
import { updateProfile, uploadAvatar } from "@/lib/supabase/profiles";
import { getProfileStats, type ProfileStats } from "@/lib/supabase/stats";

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

function deriveInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (
    parts[0].charAt(0) + parts[parts.length - 1].charAt(0)
  ).toUpperCase();
}

export default function ProfileScreen() {
  const { colors } = useTheme();
  const bottomPadding = useScrollPadding();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);

  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile?.display_name || "");
  const [isSavingName, setIsSavingName] = useState(false);

  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);
  const [showPhotoSheet, setShowPhotoSheet] = useState(false);

  const loadStats = useCallback(async () => {
    if (!user?.id) return;
    setIsLoadingStats(true);
    const { stats: result } = await getProfileStats(user.id);
    setStats(result);
    setIsLoadingStats(false);
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return;
    loadStats();
  }, [user?.id, loadStats]);

  if (!user || !profile) {
    return (
      <SafeScreen edges={["top"]} scrollable>
        <ProfileSkeleton />
      </SafeScreen>
    );
  }

  const displayName = profile.display_name?.trim() || "";
  const initials = deriveInitials(displayName);
  const isAnonymous = profile.is_anonymous;

  function handleStartEditingName() {
    setNameDraft(displayName);
    setIsEditingName(true);
  }

  function handleCancelEditingName() {
    setIsEditingName(false);
    setNameDraft(displayName);
  }

  async function handleSaveName() {
    const name = nameDraft.trim();
    if (name.length < 1 || !user?.id) {
      setIsEditingName(false);
      return;
    }
    setIsSavingName(true);
    await updateProfile(user.id, { display_name: name });
    await refreshProfile();
    setIsSavingName(false);
    setIsEditingName(false);
    useToastStore.getState().show({
      message: "Name updated.",
      type: "success",
    });
  }

  function handleChangeAvatar() {
    setShowPhotoSheet(true);
  }

  async function pickAvatar(source: "camera" | "library") {
    const perm =
      source === "camera"
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm.status !== "granted") {
      useConfirmStore.getState().show({
        title:
          source === "camera" ? "Camera access needed" : "Photo access needed",
        message:
          source === "camera"
            ? "Enable camera access in your phone settings to take a photo."
            : "Enable photo access in your phone settings to pick a photo.",
        confirmLabel: "Open settings",
        icon: source === "camera" ? "Camera" : "Image",
        onConfirm: () => {
          Linking.openSettings().catch(() => {});
        },
      });
      return;
    }
    const result =
      source === "camera"
        ? await ImagePicker.launchCameraAsync({
            quality: 0.7,
            allowsEditing: true,
            aspect: [1, 1],
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.7,
            allowsEditing: true,
            aspect: [1, 1],
          });
    if (result.canceled || !result.assets[0] || !user?.id) return;

    setIsUploadingAvatar(true);
    const { url, error } = await uploadAvatar(user.id, result.assets[0].uri);
    if (error || !url) {
      setIsUploadingAvatar(false);
      useToastStore.getState().show({
        message: "Couldn't upload photo. Please try again.",
        type: "error",
      });
      return;
    }
    await updateProfile(user.id, { avatar_url: url });
    await refreshProfile();
    setIsUploadingAvatar(false);
    safeHaptic(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    );
    useToastStore.getState().show({
      message: "Photo updated.",
      type: "success",
    });
  }

  async function handleSignOut() {
    setShowSignOutConfirm(false);
    await signOut();
    // Root layout listens to auth changes and redirects.
  }

  return (
    <SafeScreen
      edges={["top"]}
      scrollable
      contentContainerStyle={{ paddingBottom: bottomPadding }}
    >
      {/* Header */}
      <View
        style={{
          paddingHorizontal: SPACING["2xl"],
          paddingTop: SPACING.md,
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Text variant="h1" color={colors.textHigh}>
          Profile
        </Text>
        <AnimatedPressable
          onPress={() => router.push("/settings")}
          haptic="none"
          hitSlop={12}
          accessibilityLabel="Settings"
          style={{
            width: 36,
            height: 36,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name="Settings" size="lg" color={colors.textMid} />
        </AnimatedPressable>
      </View>

      <View style={{ height: SPACING.xl }} />

      {/* Identity block */}
      <View
        style={{
          paddingHorizontal: SPACING["2xl"],
          alignItems: "center",
        }}
      >
        <Pressable
          onPress={handleChangeAvatar}
          disabled={isUploadingAvatar}
          accessibilityRole="button"
          accessibilityLabel="Change profile photo"
          style={{
            width: 110,
            height: 110,
            position: "relative",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {/* Clipped avatar circle */}
          <View
            style={{
              width: 110,
              height: 110,
              borderRadius: 55,
              overflow: "hidden",
              backgroundColor: colors.bgSurface2,
              borderWidth: 2,
              borderColor: colors.borderSubtle,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {isUploadingAvatar ? (
              <ActivityIndicator color={colors.accentPrimary} />
            ) : profile.avatar_url ? (
              <Image
                source={{ uri: profile.avatar_url }}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
              />
            ) : initials ? (
              <Text
                color={colors.accentPrimary}
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 42,
                  lineHeight: 50,
                }}
              >
                {initials}
              </Text>
            ) : (
              <Icon name="User" size="2xl" color={colors.textLow} />
            )}
          </View>

          {/* Pencil badge — outside the clipped circle so it never gets cut off */}
          <View
            style={{
              position: "absolute",
              bottom: 0,
              right: 0,
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: colors.accentPrimary,
              borderWidth: 2,
              borderColor: colors.bgBase,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="Pencil" size="xs" color={colors.bgBase} />
          </View>
        </Pressable>

        <View style={{ height: SPACING.md }} />

        {/* Name — inline editable */}
        {isEditingName ? (
          <View style={{ alignItems: "center" }}>
            <TextInput
              value={nameDraft}
              onChangeText={setNameDraft}
              autoFocus
              placeholder="Your name"
              placeholderTextColor={colors.textLow}
              style={{
                fontFamily: FONTS.display,
                fontSize: 22,
                lineHeight: 28,
                color: colors.textHigh,
                textAlign: "center",
                borderBottomWidth: 1,
                borderColor: colors.accentPrimary,
                minWidth: 160,
                paddingVertical: 4,
              }}
              onSubmitEditing={handleSaveName}
              returnKeyType="done"
            />
            <View
              style={{
                flexDirection: "row",
                gap: SPACING.sm,
                marginTop: SPACING.sm,
              }}
            >
              <Pressable
                onPress={handleCancelEditingName}
                hitSlop={8}
                disabled={isSavingName}
                accessibilityRole="button"
                accessibilityLabel="Cancel"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: colors.bgSurface2,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon name="X" size="sm" color={colors.textMid} />
              </Pressable>
              <Pressable
                onPress={handleSaveName}
                hitSlop={8}
                disabled={isSavingName}
                accessibilityRole="button"
                accessibilityLabel="Save name"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: colors.accentPrimary,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: isSavingName ? 0.6 : 1,
                }}
              >
                <Icon name="Check" size="sm" color={colors.bgBase} />
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable
            onPress={handleStartEditingName}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Edit name"
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.xs,
            }}
          >
            <Text variant="h1" color={colors.textHigh} align="center">
              {displayName || "Add your name"}
            </Text>
            <Icon name="Pencil" size="xs" color={colors.textMid} />
          </Pressable>
        )}

        <View style={{ height: SPACING.xs }} />

        {/* Email / anonymous indicator */}
        {user.email ? (
          <Text variant="bodySm" color={colors.textMid} align="center">
            {user.email}
          </Text>
        ) : (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.xs,
            }}
          >
            <Icon name="Shield" size="xs" color={colors.textLow} />
            <Text variant="bodySm" color={colors.textMid}>
              Anonymous account
            </Text>
          </View>
        )}
      </View>

      <View style={{ height: SPACING["2xl"] }} />

      {/* Journey stats */}
      <View style={{ paddingHorizontal: SPACING["2xl"] }}>
        <Text
          variant="label"
          uppercase
          color={colors.textLow}
          style={{ letterSpacing: 1 }}
        >
          Your journey
        </Text>
      </View>

      <View style={{ height: SPACING.md }} />

      {isLoadingStats || !stats ? (
        <View
          style={{
            paddingHorizontal: SPACING["2xl"],
            flexDirection: "row",
            flexWrap: "wrap",
            gap: SPACING.md,
          }}
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <View key={i} style={{ width: "48%" }}>
              <Skeleton height={90} radius={RADIUS.xl} />
            </View>
          ))}
        </View>
      ) : (
        <View
          style={{
            paddingHorizontal: SPACING["2xl"],
            flexDirection: "row",
            flexWrap: "wrap",
            gap: SPACING.md,
          }}
        >
          {[
            {
              icon: "Leaf",
              value: stats.moodCheckIns,
              label: "check-ins",
            },
            {
              icon: "BookOpen",
              value: stats.journalEntries,
              label: "journal entries",
            },
            {
              icon: "Wind",
              value: stats.breathingSessions,
              label: "breathing sessions",
            },
            {
              icon: "Clock",
              value: stats.breathingMinutes,
              label: "minutes breathed",
            },
          ].map((stat) => (
            <View key={stat.label} style={{ width: "48%" }}>
              <Card tier={2} style={{ padding: SPACING.lg, gap: SPACING.xs }}>
                <Icon
                  name={stat.icon}
                  size="md"
                  color={colors.accentPrimary}
                />
                <Text variant="h2" color={colors.textHigh}>
                  {stat.value}
                </Text>
                <Text variant="caption" color={colors.textMid}>
                  {stat.label}
                </Text>
              </Card>
            </View>
          ))}
        </View>
      )}

      <View style={{ height: SPACING.xl }} />

      {/* Mood analytics chart */}
      <View style={{ paddingHorizontal: SPACING["2xl"] }}>
        <Text
          variant="label"
          uppercase
          color={colors.textLow}
          style={{ letterSpacing: 1, marginBottom: SPACING.md }}
        >
          Your moods
        </Text>
        <MoodChart />
      </View>

      <View style={{ height: SPACING["2xl"] }} />

      {/* Actions list */}
      <View
        style={{
          paddingHorizontal: SPACING["2xl"],
          gap: SPACING.sm,
        }}
      >
        {isAnonymous ? (
          <Pressable
            onPress={() => router.push("/upgrade-account")}
            accessibilityRole="button"
            accessibilityLabel="Add email to save your data"
            style={{
              backgroundColor: hexToRgba(colors.accentPrimary, 0.08),
              borderRadius: RADIUS.lg,
              borderWidth: 1,
              borderColor: hexToRgba(colors.accentPrimary, 0.4),
              padding: SPACING.md,
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.md,
            }}
          >
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: hexToRgba(colors.accentPrimary, 0.15),
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon
                name="ShieldCheck"
                size="md"
                color={colors.accentPrimary}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="bodyEmphasis" color={colors.textHigh}>
                Add email to save your data
              </Text>
              <Text
                variant="caption"
                color={colors.textMid}
                style={{ marginTop: 2 }}
              >
                Keep Antar on any device. Takes a minute.
              </Text>
            </View>
            <Icon name="ChevronRight" size="sm" color={colors.textLow} />
          </Pressable>
        ) : null}

        <Pressable
          onPress={() => router.push("/settings")}
          accessibilityRole="button"
          accessibilityLabel="Settings"
          style={{
            backgroundColor: colors.bgSurface1,
            borderRadius: RADIUS.lg,
            borderWidth: 1,
            borderColor: colors.borderSubtle,
            padding: SPACING.md,
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.md,
            }}
          >
            <Icon name="Settings" size="md" color={colors.textMid} />
            <Text variant="bodyEmphasis" color={colors.textHigh}>
              Settings
            </Text>
          </View>
          <Icon name="ChevronRight" size="sm" color={colors.textLow} />
        </Pressable>

        <Pressable
          onPress={() => router.push("/care")}
          accessibilityRole="button"
          accessibilityLabel="Support"
          style={{
            backgroundColor: colors.bgSurface1,
            borderRadius: RADIUS.lg,
            borderWidth: 1,
            borderColor: colors.borderSubtle,
            padding: SPACING.md,
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.md,
            }}
          >
            <Icon name="LifeBuoy" size="md" color={colors.textMid} />
            <Text variant="bodyEmphasis" color={colors.textHigh}>
              Support
            </Text>
          </View>
          <Icon name="ChevronRight" size="sm" color={colors.textLow} />
        </Pressable>
      </View>

      <View style={{ height: SPACING.xl }} />

      {/* Sign out */}
      <View style={{ paddingHorizontal: SPACING["2xl"] }}>
        <Button
          variant="secondary"
          size="md"
          label="Sign out"
          onPress={() => setShowSignOutConfirm(true)}
          fullWidth
          leadingIcon={
            <Icon name="LogOut" size="sm" color={colors.textHigh} />
          }
        />
      </View>

      <View style={{ height: SPACING.lg }} />

      {/* Sign-out confirmation modal */}
      <Modal
        animationType="fade"
        transparent
        visible={showSignOutConfirm}
        onRequestClose={() => setShowSignOutConfirm(false)}
      >
        <Pressable
          onPress={() => setShowSignOutConfirm(false)}
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.6)",
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: SPACING["2xl"],
          }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              width: "100%",
              maxWidth: 360,
              backgroundColor: colors.bgSurface1,
              borderRadius: RADIUS["2xl"],
              padding: SPACING.xl,
              borderWidth: 1,
              borderColor: colors.borderSubtle,
            }}
          >
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: hexToRgba(colors.accentWarm, 0.1),
                alignItems: "center",
                justifyContent: "center",
                alignSelf: "center",
                marginBottom: SPACING.md,
              }}
            >
              <Icon name="LogOut" size="md" color={colors.accentWarm} />
            </View>
            <Text variant="h3" color={colors.textHigh} align="center">
              {isAnonymous
                ? "Sign out and lose your data?"
                : "Sign out of Antar?"}
            </Text>
            <Text
              variant="bodySm"
              color={colors.textMid}
              align="center"
              style={{ marginTop: SPACING.xs }}
            >
              {isAnonymous
                ? "You're using an anonymous account. Signing out will permanently delete your data. Add an email first to keep it."
                : "You can sign back in any time with the same email."}
            </Text>
            <View
              style={{
                flexDirection: "row",
                gap: SPACING.sm,
                marginTop: SPACING.xl,
              }}
            >
              <Pressable
                onPress={() => setShowSignOutConfirm(false)}
                accessibilityRole="button"
                accessibilityLabel="Cancel"
                style={{
                  flex: 1,
                  paddingVertical: SPACING.md,
                  borderRadius: RADIUS.lg,
                  borderWidth: 1,
                  borderColor: colors.borderSubtle,
                  alignItems: "center",
                }}
              >
                <Text variant="bodyEmphasis" color={colors.textHigh}>
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                onPress={handleSignOut}
                accessibilityRole="button"
                accessibilityLabel="Sign out"
                style={{
                  flex: 1,
                  paddingVertical: SPACING.md,
                  borderRadius: RADIUS.lg,
                  backgroundColor: colors.danger,
                  alignItems: "center",
                }}
              >
                <Text variant="bodyEmphasis" color={colors.bgBase}>
                  Sign out
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <ActionSheet
        visible={showPhotoSheet}
        title="Update photo"
        onClose={() => setShowPhotoSheet(false)}
        options={[
          {
            label: "Camera",
            icon: "Camera",
            onPress: () => pickAvatar("camera"),
          },
          {
            label: "Library",
            icon: "Image",
            onPress: () => pickAvatar("library"),
          },
        ]}
      />
    </SafeScreen>
  );
}
