import { useState } from "react";
import { View } from "react-native";

import SafeScreen from "@/components/layout/SafeScreen";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import Input from "@/components/ui/Input";
import Text from "@/components/ui/Text";
import MediaCard from "@/components/features/media/MediaCard";
import AudioRow from "@/components/features/media/AudioRow";
import useTheme from "@/hooks/useTheme";
import { MOODS } from "@/constants/moods";
import { RECOMMENDATIONS } from "@/lib/recommendations/content";
import { SPACING } from "@/constants/spacing";
import { TYPE_SCALE, type TypeVariant } from "@/constants/typography";

const ICON_NAMES = [
  "Mail",
  "Lock",
  "Eye",
  "Heart",
  "Wind",
  "Flame",
  "Moon",
  "Smile",
  "Meh",
  "Frown",
  "Laugh",
  "Angry",
  "Home",
  "MessageCircle",
  "BookOpen",
  "User",
];

const TYPE_VARIANTS = Object.keys(TYPE_SCALE) as TypeVariant[];

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ marginBottom: 32 }}>
      <Text
        variant="label"
        color={colors.textMid}
        uppercase
        style={{ marginBottom: 16 }}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

export default function Showcase() {
  const { colors, mode, setMode } = useTheme();

  const [plainValue, setPlainValue] = useState("");
  const [leadingValue, setLeadingValue] = useState("");
  const [bothValue, setBothValue] = useState("secret");
  const [bothVisible, setBothVisible] = useState(false);
  const [actionValue, setActionValue] = useState("");
  const [errorValue, setErrorValue] = useState("bad@");
  const [helperValue, setHelperValue] = useState("");

  const colorSwatches: { name: string; value: string }[] = [
    { name: "bg-base", value: colors.bgBase },
    { name: "surface-1", value: colors.bgSurface1 },
    { name: "surface-2", value: colors.bgSurface2 },
    { name: "elevated", value: colors.bgElevated },
    { name: "accent-primary", value: colors.accentPrimary },
    { name: "accent-warm", value: colors.accentWarm },
    { name: "mood-calm", value: colors.moodCalm },
    { name: "mood-stressed", value: colors.moodStressed },
    { name: "mood-anxious", value: colors.moodAnxious },
    { name: "mood-happy", value: colors.moodHappy },
    { name: "mood-angry", value: colors.moodAngry },
    { name: "mood-tired", value: colors.moodTired },
    { name: "danger", value: colors.danger },
    { name: "success", value: colors.success },
  ];

  return (
    <SafeScreen
      scrollable
      contentContainerStyle={{ paddingHorizontal: 24, paddingVertical: 24 }}
    >
      <Text variant="display" style={{ marginBottom: 8 }}>
        Showcase
      </Text>
      <Text variant="bodyLg" color={colors.textMid} style={{ marginBottom: 24 }}>
        Visual verification of every primitive.
      </Text>

      <View style={{ flexDirection: "row", gap: 8, marginBottom: 32 }}>
        <Button
          variant={mode === "light" ? "primary" : "ghost"}
          size="sm"
          label="Light"
          onPress={() => setMode("light")}
          fullWidth={false}
        />
        <Button
          variant={mode === "dark" ? "primary" : "ghost"}
          size="sm"
          label="Dark"
          onPress={() => setMode("dark")}
          fullWidth={false}
        />
        <Button
          variant={mode === "system" ? "primary" : "ghost"}
          size="sm"
          label="System"
          onPress={() => setMode("system")}
          fullWidth={false}
        />
      </View>

      <Section title="Colors">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          {colorSwatches.map((swatch) => (
            <View key={swatch.name} style={{ width: 76, alignItems: "center" }}>
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 8,
                  backgroundColor: swatch.value,
                  borderWidth: 1,
                  borderColor: colors.borderSubtle,
                }}
              />
              <Text
                variant="caption"
                color={colors.textMid}
                align="center"
                style={{ marginTop: 6 }}
              >
                {swatch.name}
              </Text>
            </View>
          ))}
        </View>
      </Section>

      <Section title="Typography">
        <View style={{ gap: 10 }}>
          {TYPE_VARIANTS.map((variant) => (
            <View
              key={variant}
              style={{ flexDirection: "row", alignItems: "baseline", gap: 12 }}
            >
              <Text
                variant="caption"
                color={colors.textLow}
                style={{ width: 96 }}
              >
                {variant}
              </Text>
              <Text variant={variant}>{variant}</Text>
            </View>
          ))}
        </View>
      </Section>

      <Section title="Buttons">
        <View style={{ gap: 12 }}>
          <Button variant="primary" size="md" label="Primary md" onPress={() => {}} />
          <Button variant="primary" size="sm" label="Primary sm" onPress={() => {}} />
          <Button variant="secondary" size="md" label="Secondary md" onPress={() => {}} />
          <Button variant="secondary" size="sm" label="Secondary sm" onPress={() => {}} />
          <Button variant="ghost" size="md" label="Ghost md" onPress={() => {}} />
          <Button variant="ghost" size="sm" label="Ghost sm" onPress={() => {}} />
          <Button variant="primary" size="md" label="Disabled" disabled onPress={() => {}} />
          <Button variant="primary" size="md" label="Loading" loading onPress={() => {}} />
          <Button
            variant="primary"
            size="md"
            label="With icons"
            onPress={() => {}}
            leadingIcon={<Icon name="Mail" size="md" color={colors.bgBase} />}
            trailingIcon={<Icon name="ArrowRight" size="md" color={colors.bgBase} />}
          />
        </View>
      </Section>

      <Section title="Inputs">
        <View style={{ gap: 16 }}>
          <Input
            label="Plain"
            value={plainValue}
            onChangeText={setPlainValue}
            placeholder="Type here"
          />
          <Input
            label="With leading icon"
            value={leadingValue}
            onChangeText={setLeadingValue}
            placeholder="name@example.com"
            leadingIcon={<Icon name="Mail" size="md" color={colors.textMid} />}
          />
          <Input
            label="Leading + trailing"
            value={bothValue}
            onChangeText={setBothValue}
            placeholder="Your password"
            secureTextEntry={!bothVisible}
            leadingIcon={<Icon name="Lock" size="md" color={colors.textMid} />}
            trailingIcon={
              <Icon
                name={bothVisible ? "EyeOff" : "Eye"}
                size="md"
                color={colors.textMid}
              />
            }
            trailingIconOnPress={() => setBothVisible((v) => !v)}
            trailingIconAccessibilityLabel={
              bothVisible ? "Hide password" : "Show password"
            }
          />
          <Input
            label="Password"
            value={actionValue}
            onChangeText={setActionValue}
            placeholder="Your password"
            secureTextEntry
            trailingAction={{ label: "Forgot?", onPress: () => {} }}
          />
          <Input
            label="Email"
            value={errorValue}
            onChangeText={setErrorValue}
            placeholder="name@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            error="That email doesn't look right."
          />
          <Input
            label="Password"
            value={helperValue}
            onChangeText={setHelperValue}
            placeholder="Your password"
            secureTextEntry
            helperText="8+ characters, mix of letters and numbers"
          />
        </View>
      </Section>

      <Section title="Cards">
        <View style={{ gap: 12 }}>
          <Card tier={1}>
            <Text variant="h3">Tier 1 — hero</Text>
            <Text variant="body" color={colors.textMid} style={{ marginTop: 6 }}>
              For the most prominent surfaces on a screen.
            </Text>
          </Card>
          <Card tier={2}>
            <Text variant="h3">Tier 2 — standard</Text>
            <Text variant="body" color={colors.textMid} style={{ marginTop: 6 }}>
              Default content card.
            </Text>
          </Card>
          <Card tier={3}>
            <Text variant="h3">Tier 3 — list row</Text>
            <Text variant="body" color={colors.textMid} style={{ marginTop: 6 }}>
              Lightweight, transparent row.
            </Text>
          </Card>
        </View>
      </Section>

      <Section title="Icons">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
          {ICON_NAMES.map((name) => (
            <View key={name} style={{ width: 72, alignItems: "center" }}>
              <Icon name={name} size="lg" />
              <Text
                variant="caption"
                color={colors.textLow}
                align="center"
                style={{ marginTop: 6 }}
              >
                {name}
              </Text>
            </View>
          ))}
        </View>
      </Section>

      <Section title="Mood colors">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          {MOODS.map((mood) => {
            const moodColor = colors[mood.colorKey];
            return (
              <View key={mood.id} style={{ width: 96, alignItems: "center" }}>
                <View
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    borderWidth: 3,
                    borderColor: moodColor,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: colors.bgSurface1,
                  }}
                >
                  <Icon name={mood.iconName} size="md" color={moodColor} />
                </View>
                <Text
                  variant="caption"
                  color={colors.textHigh}
                  align="center"
                  style={{ marginTop: 8 }}
                >
                  {mood.label}
                </Text>
              </View>
            );
          })}
        </View>
      </Section>

      <Section title="Media cards">
        <View style={{ gap: SPACING.lg }}>
          <View style={{ alignItems: "flex-start" }}>
            <MediaCard
              recommendation={RECOMMENDATIONS[0]}
              variant="compact"
            />
          </View>
          <MediaCard
            recommendation={RECOMMENDATIONS[0]}
            variant="featured"
          />
        </View>
      </Section>

      <Section title="Audio row (horizontal)">
        <AudioRow
          recommendation={
            RECOMMENDATIONS.find((r) => r.type === "audio") ??
            RECOMMENDATIONS[0]
          }
        />
      </Section>

      <View style={{ height: 40 }} />
    </SafeScreen>
  );
}
