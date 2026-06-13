import {
  Pressable as RNPressable,
  TextInput,
  type TextInputProps,
  View,
} from "react-native";

import Text from "@/components/ui/Text";
import useTheme from "@/hooks/useTheme";
import { FONTS } from "@/constants/typography";
import { RADIUS } from "@/constants/spacing";

interface TrailingAction {
  label: string;
  onPress: () => void;
}

interface Props {
  label?: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  trailingIconOnPress?: () => void;
  trailingIconAccessibilityLabel?: string;
  trailingAction?: TrailingAction;
  secureTextEntry?: boolean;
  keyboardType?: TextInputProps["keyboardType"];
  autoCapitalize?: TextInputProps["autoCapitalize"];
  autoCorrect?: boolean;
  autoFocus?: boolean;
  maxLength?: TextInputProps["maxLength"];
  error?: string;
  helperText?: string;
}

export default function Input({
  label,
  value,
  onChangeText,
  placeholder,
  leadingIcon,
  trailingIcon,
  trailingIconOnPress,
  trailingIconAccessibilityLabel,
  trailingAction,
  secureTextEntry,
  keyboardType,
  autoCapitalize,
  autoCorrect,
  autoFocus,
  maxLength,
  error,
  helperText,
}: Props) {
  const { colors } = useTheme();
  const hasError = Boolean(error);
  const helperBody = error ?? helperText;
  const helperColor = hasError ? colors.danger : colors.textLow;

  return (
    <View>
      {label ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 8,
          }}
        >
          <Text variant="label" color={colors.textLow} uppercase>
            {label}
          </Text>
          {trailingAction ? (
            <RNPressable onPress={trailingAction.onPress} hitSlop={8}>
              <Text
                variant="bodySm"
                color={colors.accentPrimary}
                style={{ fontFamily: FONTS.bodySemibold }}
              >
                {trailingAction.label}
              </Text>
            </RNPressable>
          ) : null}
        </View>
      ) : null}

      <View style={{ position: "relative" }}>
        {leadingIcon ? (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: 16,
              top: 16,
              width: 20,
              height: 20,
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1,
            }}
          >
            {leadingIcon}
          </View>
        ) : null}

        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textLow}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          autoFocus={autoFocus}
          maxLength={maxLength}
          style={{
            backgroundColor: colors.bgSurface2,
            borderRadius: RADIUS.lg,
            height: 52,
            paddingLeft: leadingIcon ? 44 : 16,
            paddingRight: trailingIcon ? 48 : 16,
            fontFamily: FONTS.body,
            fontSize: 15,
            color: colors.textHigh,
            borderWidth: hasError ? 1 : 0,
            borderColor: hasError ? colors.danger : "transparent",
          }}
        />

        {trailingIcon ? (
          trailingIconOnPress ? (
            <RNPressable
              onPress={trailingIconOnPress}
              accessibilityLabel={trailingIconAccessibilityLabel}
              hitSlop={8}
              style={{
                position: "absolute",
                right: 4,
                top: 0,
                bottom: 0,
                paddingHorizontal: 12,
                alignItems: "center",
                justifyContent: "center",
                zIndex: 1,
              }}
            >
              {trailingIcon}
            </RNPressable>
          ) : (
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                right: 16,
                top: 16,
                width: 20,
                height: 20,
                alignItems: "center",
                justifyContent: "center",
                zIndex: 1,
              }}
            >
              {trailingIcon}
            </View>
          )
        ) : null}
      </View>

      {helperBody ? (
        <Text variant="caption" color={helperColor} style={{ marginTop: 8 }}>
          {helperBody}
        </Text>
      ) : null}
    </View>
  );
}
