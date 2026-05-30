import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  type ScrollViewProps,
  View,
} from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";

import useTheme from "@/hooks/useTheme";

interface Props {
  children: React.ReactNode;
  scrollable?: boolean;
  keyboardAvoiding?: boolean;
  edges?: Edge[];
  contentContainerStyle?: ScrollViewProps["contentContainerStyle"];
  backgroundColor?: string;
  bounces?: boolean;
}

export default function SafeScreen({
  children,
  scrollable = false,
  keyboardAvoiding = false,
  edges = ["top", "bottom"],
  contentContainerStyle,
  backgroundColor,
  bounces,
}: Props) {
  const { colors } = useTheme();
  const resolvedBg = backgroundColor ?? colors.bgBase;

  const body = scrollable ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      bounces={bounces}
      contentContainerStyle={[{ flexGrow: 1 }, contentContainerStyle]}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={{ flex: 1 }}>{children}</View>
  );

  const wrapped = keyboardAvoiding ? (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      {body}
    </KeyboardAvoidingView>
  ) : (
    body
  );

  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: resolvedBg }}>
      {wrapped}
    </SafeAreaView>
  );
}
