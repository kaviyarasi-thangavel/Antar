import { Modal, Pressable, View } from "react-native";

import Icon from "@/components/ui/Icon";
import AnimatedPressable from "@/components/ui/Pressable";
import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { RADIUS, SPACING } from "@/constants/spacing";
import { useConfirmStore } from "@/stores/confirmStore";

function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  if (h.length !== 6) return hex;
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function ConfirmModal() {
  const { colors } = useTheme();
  const config = useConfirmStore((s) => s.config);
  const dismiss = useConfirmStore((s) => s.dismiss);

  const visible = config !== null;

  function handleCancel() {
    config?.onCancel?.();
    dismiss();
  }

  async function handleConfirm() {
    if (!config) return;
    dismiss();
    await config.onConfirm();
  }

  const accent = config?.danger ? colors.danger : colors.accentPrimary;
  const iconName = config?.icon ?? (config?.danger ? "AlertTriangle" : "Info");

  return (
    <Modal
      animationType="fade"
      transparent
      visible={visible}
      onRequestClose={handleCancel}
    >
      <Pressable
        onPress={handleCancel}
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.6)",
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: SPACING["2xl"],
        }}
      >
        {config ? (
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
                backgroundColor: hexToRgba(accent, 0.1),
                alignItems: "center",
                justifyContent: "center",
                alignSelf: "center",
                marginBottom: SPACING.md,
              }}
            >
              <Icon name={iconName} size="md" color={accent} />
            </View>

            <Text variant="h3" color={colors.textHigh} align="center">
              {config.title}
            </Text>
            {config.message ? (
              <Text
                variant="bodySm"
                color={colors.textMid}
                align="center"
                style={{ marginTop: SPACING.xs }}
              >
                {config.message}
              </Text>
            ) : null}

            <View
              style={{
                flexDirection: "row",
                gap: SPACING.sm,
                marginTop: SPACING.xl,
              }}
            >
              <AnimatedPressable
                onPress={handleCancel}
                haptic="none"
                accessibilityLabel={config.cancelLabel ?? "Cancel"}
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
                  {config.cancelLabel ?? "Cancel"}
                </Text>
              </AnimatedPressable>
              <AnimatedPressable
                onPress={handleConfirm}
                haptic="light"
                accessibilityLabel={config.confirmLabel ?? "Confirm"}
                style={{
                  flex: 1,
                  paddingVertical: SPACING.md,
                  borderRadius: RADIUS.lg,
                  backgroundColor: accent,
                  alignItems: "center",
                }}
              >
                <Text variant="bodyEmphasis" color={colors.bgBase}>
                  {config.confirmLabel ?? "Confirm"}
                </Text>
              </AnimatedPressable>
            </View>
          </Pressable>
        ) : null}
      </Pressable>
    </Modal>
  );
}
