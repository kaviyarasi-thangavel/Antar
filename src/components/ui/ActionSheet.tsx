import { Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Icon from "@/components/ui/Icon";
import AnimatedPressable from "@/components/ui/Pressable";
import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { RADIUS, SPACING } from "@/constants/spacing";

export interface ActionSheetOption {
  label: string;
  icon?: string;
  onPress: () => void;
  destructive?: boolean;
}

interface ActionSheetProps {
  visible: boolean;
  title?: string;
  options: ActionSheetOption[];
  onClose: () => void;
}

export default function ActionSheet({
  visible,
  title,
  options,
  onClose,
}: ActionSheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      animationType="slide"
      transparent
      visible={visible}
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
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
            borderTopLeftRadius: RADIUS["2xl"],
            borderTopRightRadius: RADIUS["2xl"],
            paddingTop: SPACING.md,
            paddingBottom: insets.bottom + SPACING.md,
            paddingHorizontal: SPACING.lg,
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
          {title ? (
            <Text
              variant="bodySm"
              color={colors.textMid}
              align="center"
              style={{ marginBottom: SPACING.md }}
            >
              {title}
            </Text>
          ) : null}
          {options.map((opt, i) => (
            <AnimatedPressable
              key={i}
              onPress={() => {
                onClose();
                setTimeout(opt.onPress, 200);
              }}
              haptic="light"
              accessibilityLabel={opt.label}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: SPACING.md,
                paddingVertical: SPACING.md,
                paddingHorizontal: SPACING.sm,
                borderRadius: RADIUS.lg,
              }}
            >
              {opt.icon ? (
                <Icon
                  name={opt.icon}
                  size="md"
                  color={opt.destructive ? colors.danger : colors.textHigh}
                />
              ) : null}
              <Text
                variant="bodyEmphasis"
                color={opt.destructive ? colors.danger : colors.textHigh}
              >
                {opt.label}
              </Text>
            </AnimatedPressable>
          ))}
          <AnimatedPressable
            onPress={onClose}
            haptic="none"
            accessibilityLabel="Cancel"
            style={{
              marginTop: SPACING.sm,
              paddingVertical: SPACING.md,
              alignItems: "center",
              borderRadius: RADIUS.lg,
              backgroundColor: colors.bgSurface2,
            }}
          >
            <Text variant="bodyEmphasis" color={colors.textMid}>
              Cancel
            </Text>
          </AnimatedPressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
