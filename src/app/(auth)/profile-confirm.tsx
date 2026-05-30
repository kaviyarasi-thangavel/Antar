import { useMemo, useState } from "react";
import { Image, Linking, Modal, Pressable, View } from "react-native";
import * as ImagePicker from "expo-image-picker";

import SafeScreen from "@/components/layout/SafeScreen";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Input from "@/components/ui/Input";
import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { RADIUS, SPACING } from "@/constants/spacing";
import { updateProfile, uploadAvatar } from "@/lib/supabase/profiles";
import { useAuthStore } from "@/stores/authStore";
import { useConfirmStore } from "@/stores/confirmStore";
import { useToastStore } from "@/stores/toastStore";

export default function ProfileConfirmScreen() {
  const { colors } = useTheme();

  const [name, setName] = useState("");
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [showPhotoSheet, setShowPhotoSheet] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const initials = useMemo(() => {
    if (!name.trim()) return "";
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0][0].toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }, [name]);

  const canContinue = name.trim().length >= 2 && !isSaving;

  const openPhotoSheet = () => setShowPhotoSheet(true);
  const closePhotoSheet = () => setShowPhotoSheet(false);

  const handleTakePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      useConfirmStore.getState().show({
        title: "Camera access needed",
        message:
          "Enable camera access in your phone settings to take a profile photo.",
        confirmLabel: "Open settings",
        icon: "Camera",
        onConfirm: () => {
          Linking.openSettings().catch(() => {});
        },
      });
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled) return;
    setPhotoUri(result.assets[0].uri);
    closePhotoSheet();
  };

  const handlePickFromGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      useConfirmStore.getState().show({
        title: "Photo access needed",
        message:
          "Enable photo access in your phone settings to choose a profile photo.",
        confirmLabel: "Open settings",
        icon: "Image",
        onConfirm: () => {
          Linking.openSettings().catch(() => {});
        },
      });
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled) return;
    setPhotoUri(result.assets[0].uri);
    closePhotoSheet();
  };

  const handleRemovePhoto = () => {
    setPhotoUri(null);
    closePhotoSheet();
  };

  const handleContinue = async () => {
    if (!canContinue) return;
    const user = useAuthStore.getState().user;
    if (!user) {
      useToastStore.getState().show({
        message: "Please sign in to continue.",
        type: "error",
      });
      return;
    }

    setIsSaving(true);
    try {
      let avatarUrl: string | null = null;
      if (photoUri) {
        console.log("[profile-confirm] uploading avatar…");
        const { url, error: uploadError } = await uploadAvatar(
          user.id,
          photoUri,
        );
        if (uploadError) {
          console.warn("[profile-confirm] avatar upload failed", uploadError);
          useToastStore.getState().show({
            message:
              "Couldn't upload photo. Try again, or skip the photo for now.",
            type: "error",
          });
          return;
        }
        avatarUrl = url;
      }

      console.log("[profile-confirm] saving name", name.trim());
      const { error: updateError } = await updateProfile(user.id, {
        display_name: name.trim(),
        avatar_url: avatarUrl,
      });
      if (updateError) {
        console.warn("[profile-confirm] update failed", updateError);
        useToastStore.getState().show({
          message: "Couldn't save profile. Please try again.",
          type: "error",
        });
        return;
      }

      // Refresh so root layout sees the new display_name and routes onward.
      await useAuthStore.getState().refreshProfile();
      useToastStore.getState().show({
        message: "You're all set.",
        type: "success",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeScreen
      edges={["top", "bottom"]}
      scrollable
      keyboardAvoiding
      contentContainerStyle={{ paddingHorizontal: SPACING["2xl"] }}
    >
      <View style={{ paddingTop: SPACING.lg, alignItems: "center" }}>
        <Icon name="Leaf" size="lg" color={colors.accentPrimary} />
        <Text variant="h1" align="center" style={{ marginTop: SPACING.md }}>
          Almost there.
        </Text>
        <Text
          variant="bodyLg"
          color={colors.textMid}
          align="center"
          style={{ marginTop: SPACING.xs }}
        >
          Set your name and add a photo. You can change these any time.
        </Text>
      </View>

      <View style={{ marginTop: SPACING["3xl"], alignItems: "center" }}>
        <Pressable
          onPress={openPhotoSheet}
          accessibilityLabel={photoUri ? "Change profile photo" : "Add profile photo"}
          accessibilityRole="button"
          disabled={isSaving}
        >
          <View
            style={{
              width: 96,
              height: 96,
              borderRadius: RADIUS.full,
              backgroundColor: colors.bgSurface2,
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
              borderWidth: 2,
              borderColor: colors.borderSubtle,
            }}
          >
            {photoUri ? (
              <Image
                source={{ uri: photoUri }}
                style={{ width: 96, height: 96 }}
                resizeMode="cover"
              />
            ) : initials ? (
              <Text
                style={{
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 36,
                  color: colors.accentPrimary,
                }}
              >
                {initials}
              </Text>
            ) : (
              <Icon name="User" size="2xl" color={colors.textLow} />
            )}
          </View>
        </Pressable>

        <Pressable
          onPress={openPhotoSheet}
          hitSlop={12}
          style={{ marginTop: SPACING.sm }}
          disabled={isSaving}
        >
          <Text variant="bodySm" color={colors.accentPrimary} align="center">
            {photoUri ? "Change photo" : "Add a photo"}
          </Text>
        </Pressable>
      </View>

      <View style={{ marginTop: SPACING.xl }}>
        <Input
          label="Your name"
          value={name}
          onChangeText={setName}
          placeholder="What should we call you?"
          leadingIcon={<Icon name="User" size="md" />}
          autoCapitalize="words"
          autoCorrect={false}
          autoFocus
          maxLength={40}
        />
      </View>

      <View style={{ marginTop: SPACING.xl, marginBottom: SPACING.lg }}>
        <Button
          variant="primary"
          size="md"
          label="Continue"
          onPress={() => {
            handleContinue();
          }}
          disabled={!canContinue}
          loading={isSaving}
          fullWidth
        />
      </View>

      <Modal
        animationType="slide"
        transparent
        visible={showPhotoSheet}
        onRequestClose={closePhotoSheet}
      >
        <Pressable
          onPress={closePhotoSheet}
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.5)",
            justifyContent: "flex-end",
          }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              backgroundColor: colors.bgSurface1,
              borderTopLeftRadius: RADIUS["3xl"],
              borderTopRightRadius: RADIUS["3xl"],
              paddingHorizontal: SPACING["2xl"],
              paddingTop: SPACING.lg,
              paddingBottom: SPACING["2xl"] + 16,
            }}
          >
            <View
              style={{
                width: 36,
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.borderDefault,
                alignSelf: "center",
                marginBottom: SPACING.lg,
              }}
            />

            <Text variant="h3" align="center">
              Profile photo
            </Text>

            <View style={{ marginTop: SPACING.lg }}>
              <Pressable
                onPress={handleTakePhoto}
                accessibilityRole="button"
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: SPACING.md,
                }}
              >
                <View style={{ marginRight: SPACING.lg }}>
                  <Icon name="Camera" size="md" color={colors.accentPrimary} />
                </View>
                <Text variant="bodyLg" color={colors.textHigh}>
                  Take a photo
                </Text>
              </Pressable>

              <Pressable
                onPress={handlePickFromGallery}
                accessibilityRole="button"
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: SPACING.md,
                }}
              >
                <View style={{ marginRight: SPACING.lg }}>
                  <Icon name="Image" size="md" color={colors.accentPrimary} />
                </View>
                <Text variant="bodyLg" color={colors.textHigh}>
                  Choose from gallery
                </Text>
              </Pressable>

              {photoUri ? (
                <Pressable
                  onPress={handleRemovePhoto}
                  accessibilityRole="button"
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    paddingVertical: SPACING.md,
                  }}
                >
                  <View style={{ marginRight: SPACING.lg }}>
                    <Icon name="Trash2" size="md" color={colors.danger} />
                  </View>
                  <Text variant="bodyLg" color={colors.danger}>
                    Remove photo
                  </Text>
                </Pressable>
              ) : null}
            </View>

            <View
              style={{
                marginTop: SPACING.md,
                height: 1,
                backgroundColor: colors.borderSubtle,
              }}
            />

            <Pressable
              onPress={closePhotoSheet}
              accessibilityRole="button"
              style={{
                marginTop: SPACING.md,
                alignItems: "center",
                paddingVertical: SPACING.md,
              }}
            >
              <Text variant="bodyLg" color={colors.textMid}>
                Cancel
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeScreen>
  );
}
