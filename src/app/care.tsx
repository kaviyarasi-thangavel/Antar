import { useCallback, useEffect, useState } from "react";
import {
  Linking,
  Modal,
  Platform,
  Pressable,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";

import SafeScreen from "@/components/layout/SafeScreen";
import CareSkeleton from "@/components/skeletons/CareSkeleton";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import AnimatedPressable from "@/components/ui/Pressable";
import Input from "@/components/ui/Input";
import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { RADIUS, SPACING } from "@/constants/spacing";
import { FONTS } from "@/constants/typography";
import { useAuthStore } from "@/stores/authStore";
import { useConfirmStore } from "@/stores/confirmStore";
import { useToastStore } from "@/stores/toastStore";
import {
  addContact,
  deleteContact,
  getContacts,
  type SupportContact,
} from "@/lib/supabase/contacts";
import {
  CRISIS_RESOURCES,
  EMERGENCY_NUMBER,
  type CrisisResource,
} from "@/lib/care/resources";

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

function getInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed[0].toUpperCase() : "?";
}

export default function CareScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const userId = useAuthStore((s) => s.user?.id);

  const [contacts, setContacts] = useState<SupportContact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);

  const [showAddSheet, setShowAddSheet] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [relationship, setRelationship] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const loadContacts = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      const { contacts: list, error } = await getContacts(userId);
      if (error) console.warn("[care] load contacts failed", error);
      setContacts(list);
    } finally {
      setIsLoading(false);
      setHasLoadedOnce(true);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    loadContacts();
  }, [userId, loadContacts]);

  // ---- handlers ----

  function handleCallEmergency() {
    safeHaptic(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
    );
    Linking.openURL(`tel:${EMERGENCY_NUMBER}`).catch(() => {
      useToastStore.getState().show({
        message: "Couldn't open dialer. Try dialing manually.",
        type: "error",
      });
    });
  }

  function handleCallResource(resource: CrisisResource) {
    safeHaptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
    const clean = resource.number.replace(/[^0-9+]/g, "");
    Linking.openURL(`tel:${clean}`).catch(() => {
      useToastStore.getState().show({
        message: "Couldn't open dialer. Try dialing manually.",
        type: "error",
      });
    });
  }

  function handleCallContact(contact: SupportContact) {
    safeHaptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
    const clean = contact.phone.replace(/[^0-9+]/g, "");
    Linking.openURL(`tel:${clean}`).catch(() => {
      useToastStore.getState().show({
        message: "Couldn't open dialer. Try dialing manually.",
        type: "error",
      });
    });
  }

  function handleDeleteContact(contact: SupportContact) {
    useConfirmStore.getState().show({
      title: `Remove ${contact.name}?`,
      message: "You can add them back any time.",
      confirmLabel: "Remove",
      danger: true,
      icon: "Trash2",
      onConfirm: async () => {
        const { error } = await deleteContact(contact.id);
        if (error) {
          console.warn("[care] delete failed", error);
          useToastStore.getState().show({
            message: "Couldn't remove. Please try again.",
            type: "error",
          });
          return;
        }
        loadContacts();
        useToastStore.getState().show({
          message: "Contact removed.",
          type: "info",
        });
      },
    });
  }

  function openAddSheet() {
    setName("");
    setPhone("");
    setRelationship("");
    setShowAddSheet(true);
  }

  function closeAddSheet() {
    setShowAddSheet(false);
  }

  async function handleAddContact() {
    if (!userId || name.trim().length < 2 || phone.trim().length < 6) return;
    setIsSaving(true);
    const { error } = await addContact(userId, {
      name: name.trim(),
      phone: phone.trim(),
      relationship: relationship.trim() || undefined,
    });
    setIsSaving(false);
    if (error) {
      console.warn("[care] add contact failed", error);
      useToastStore.getState().show({
        message: "Couldn't save. Please try again.",
        type: "error",
      });
      return;
    }
    safeHaptic(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    );
    closeAddSheet();
    loadContacts();
    useToastStore.getState().show({
      message: "Added to your circle.",
      type: "success",
    });
  }

  // ---- render helpers ----

  const renderResourceCard = (
    resource: CrisisResource,
    tint: "primary" | "warm",
  ) => {
    const iconTint =
      tint === "primary" ? colors.accentPrimary : colors.accentWarm;
    return (
      <AnimatedPressable
        key={resource.id}
        onPress={() => handleCallResource(resource)}
        haptic="none"
        accessibilityLabel={`Call ${resource.name}`}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: SPACING.md,
          padding: SPACING.lg,
          backgroundColor: colors.bgSurface1,
          borderRadius: RADIUS.xl,
          borderWidth: 1,
          borderColor: colors.borderSubtle,
        }}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: hexToRgba(iconTint, 0.12),
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name="Phone" size="sm" color={iconTint} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="bodyEmphasis" color={colors.textHigh}>
            {resource.name}
          </Text>
          <View style={{ height: SPACING.xs }} />
          <Text variant="caption" color={colors.textMid}>
            {resource.availability}
          </Text>
        </View>
        <Icon name="ChevronRight" size="sm" color={colors.textLow} />
      </AnimatedPressable>
    );
  };

  const crisisResources = CRISIS_RESOURCES.filter(
    (r) => r.category === "crisis",
  );
  const generalResources = CRISIS_RESOURCES.filter(
    (r) => r.category === "general",
  );

  if (!hasLoadedOnce && isLoading) {
    return (
      <SafeScreen edges={["top", "bottom"]} scrollable>
        <CareSkeleton />
      </SafeScreen>
    );
  }

  return (
    <SafeScreen edges={["top", "bottom"]} scrollable>
      {/* Header */}
      <View
        style={{
          paddingHorizontal: SPACING["2xl"],
          paddingTop: SPACING.md,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <AnimatedPressable
          onPress={() => router.back()}
          haptic="none"
          hitSlop={12}
          accessibilityLabel="Go back"
          style={{
            width: 36,
            height: 36,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name="ChevronLeft" size="lg" color={colors.textHigh} />
        </AnimatedPressable>
        <Text variant="h2" color={colors.textHigh}>
          Support
        </Text>
        <View style={{ width: 36, height: 36 }} />
      </View>

      <View style={{ height: SPACING.xl }} />

      {/* Urgent banner */}
      <View style={{ paddingHorizontal: SPACING["2xl"] }}>
        <View
          style={{
            padding: SPACING.lg,
            borderRadius: RADIUS.xl,
            backgroundColor: hexToRgba(colors.danger, 0.08),
            borderWidth: 1,
            borderColor: hexToRgba(colors.danger, 0.3),
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.sm,
            }}
          >
            <Icon name="AlertCircle" size="sm" color={colors.danger} />
            <Text variant="bodyEmphasis" color={colors.textHigh}>
              If you're in immediate danger
            </Text>
          </View>
          <Text
            variant="bodySm"
            color={colors.textMid}
            style={{ marginTop: SPACING.sm }}
          >
            Call emergency services or someone you trust right now.
          </Text>
          <View style={{ marginTop: SPACING.md }}>
            <AnimatedPressable
              onPress={handleCallEmergency}
              haptic="none"
              accessibilityLabel={`Call ${EMERGENCY_NUMBER}`}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: SPACING.sm,
                paddingVertical: SPACING.md,
                paddingHorizontal: SPACING.lg,
                borderRadius: RADIUS.lg,
                backgroundColor: colors.danger,
              }}
            >
              <Icon
                name="Phone"
                size="sm"
                color={colors.bgBase}
                fill={colors.bgBase}
              />
              <Text variant="button" color={colors.bgBase}>
                Call {EMERGENCY_NUMBER}
              </Text>
            </AnimatedPressable>
          </View>
        </View>
      </View>

      <View style={{ height: SPACING["2xl"] }} />

      {/* Crisis lines */}
      <View style={{ paddingHorizontal: SPACING["2xl"] }}>
        <Text variant="label" uppercase color={colors.textLow}>
          Crisis lines
        </Text>
        <View style={{ height: SPACING.md }} />
        <View style={{ gap: SPACING.sm }}>
          {crisisResources.map((r) => renderResourceCard(r, "primary"))}
        </View>
      </View>

      <View style={{ height: SPACING.xl }} />

      {/* People in your corner */}
      <View style={{ paddingHorizontal: SPACING["2xl"] }}>
        <Text variant="label" uppercase color={colors.textLow}>
          People in your corner
        </Text>
        <Text
          variant="bodySm"
          color={colors.textMid}
          style={{ marginTop: SPACING.xs }}
        >
          Add the people you trust most. Tap to call.
        </Text>

        <View style={{ height: SPACING.md }} />

        {contacts.length === 0 ? (
          <View
            style={{
              padding: SPACING.lg,
              alignItems: "center",
              backgroundColor: colors.bgSurface1,
              borderRadius: RADIUS.xl,
              borderWidth: 1,
              borderColor: colors.borderSubtle,
            }}
          >
            <View style={{ opacity: 0.6 }}>
              <Icon name="Heart" size="xl" color={colors.textLow} />
            </View>
            <View style={{ height: SPACING.sm }} />
            <Text variant="bodySm" color={colors.textMid} align="center">
              You haven't added anyone yet.
            </Text>
            <View style={{ height: SPACING.md }} />
            <Button
              variant="primary"
              size="sm"
              label="Add a friend"
              onPress={openAddSheet}
            />
          </View>
        ) : (
          <View style={{ gap: SPACING.sm }}>
            {contacts.map((contact) => (
              <AnimatedPressable
                key={contact.id}
                onPress={() => handleCallContact(contact)}
                onLongPress={() => handleDeleteContact(contact)}
                delayLongPress={400}
                haptic="none"
                accessibilityLabel={`Call ${contact.name}`}
                accessibilityHint="Long-press to remove"
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: SPACING.md,
                  padding: SPACING.lg,
                  backgroundColor: colors.bgSurface1,
                  borderRadius: RADIUS.xl,
                  borderWidth: 1,
                  borderColor: colors.borderSubtle,
                }}
              >
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: hexToRgba(colors.accentWarm, 0.15),
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text variant="bodyEmphasis" color={colors.accentWarm}>
                    {getInitial(contact.name)}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="bodyEmphasis" color={colors.textHigh}>
                    {contact.name}
                  </Text>
                  <Text
                    variant="caption"
                    color={colors.textMid}
                    style={{ marginTop: 2 }}
                  >
                    {contact.relationship || contact.phone}
                  </Text>
                </View>
                <Icon name="Phone" size="sm" color={colors.accentPrimary} />
              </AnimatedPressable>
            ))}

            <View style={{ height: SPACING.xs }} />
            <Button
              variant="ghost"
              size="sm"
              label="+ Add another"
              onPress={openAddSheet}
              fullWidth
            />
          </View>
        )}
      </View>

      <View style={{ height: SPACING.xl }} />

      {/* General support */}
      {generalResources.length > 0 ? (
        <View style={{ paddingHorizontal: SPACING["2xl"] }}>
          <Text variant="label" uppercase color={colors.textLow}>
            General support
          </Text>
          <View style={{ height: SPACING.md }} />
          <View style={{ gap: SPACING.sm }}>
            {generalResources.map((r) => renderResourceCard(r, "warm"))}
          </View>
        </View>
      ) : null}

      <View style={{ height: SPACING.xl }} />

      {/* Footer note */}
      <View style={{ paddingHorizontal: SPACING["2xl"] }}>
        <Text variant="caption" color={colors.textLow} align="center">
          These resources are for emotional support. They aren't a substitute
          for emergency services. If you're in immediate danger, call{" "}
          {EMERGENCY_NUMBER}.
        </Text>
      </View>

      <View style={{ height: SPACING["2xl"] }} />

      {/* Add-contact bottom sheet */}
      <Modal
        animationType="slide"
        transparent
        visible={showAddSheet}
        onRequestClose={closeAddSheet}
      >
        <Pressable
          onPress={closeAddSheet}
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.6)",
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
              paddingTop: SPACING.md,
              paddingBottom: SPACING["2xl"] + insets.bottom,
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

            <Text variant="h2" color={colors.textHigh}>
              Add a friend
            </Text>
            <Text
              variant="bodySm"
              color={colors.textMid}
              style={{ marginTop: SPACING.xs }}
            >
              Someone you trust. Tap to call later.
            </Text>

            <View style={{ height: SPACING.xl }} />

            <Input
              label="Name"
              value={name}
              onChangeText={setName}
              placeholder="Their name"
              autoCapitalize="words"
            />
            <View style={{ height: SPACING.md }} />
            <Input
              label="Phone"
              value={phone}
              onChangeText={setPhone}
              placeholder="+91 98765 43210"
              keyboardType="phone-pad"
            />
            <View style={{ height: SPACING.md }} />
            <Input
              label="Relationship (optional)"
              value={relationship}
              onChangeText={setRelationship}
              placeholder="Sister, Best friend, etc."
              autoCapitalize="sentences"
            />

            <View style={{ height: SPACING.xl }} />

            <Button
              variant="primary"
              size="md"
              label="Save"
              loading={isSaving}
              disabled={
                isSaving ||
                name.trim().length < 2 ||
                phone.trim().length < 6
              }
              onPress={handleAddContact}
              fullWidth
            />
            <View style={{ height: SPACING.sm }} />
            <AnimatedPressable
              onPress={closeAddSheet}
              haptic="none"
              hitSlop={12}
              accessibilityLabel="Cancel"
              disabled={isSaving}
              style={{
                paddingVertical: SPACING.md,
                alignItems: "center",
                opacity: isSaving ? 0.5 : 1,
              }}
            >
              <Text
                variant="button"
                color={colors.textMid}
                style={{ fontFamily: FONTS.bodySemibold }}
              >
                Cancel
              </Text>
            </AnimatedPressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeScreen>
  );
}
