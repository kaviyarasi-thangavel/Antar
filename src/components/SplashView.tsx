import { useEffect } from "react";
import { Dimensions, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { Leaf, Moon } from "lucide-react-native";

import useTheme from "@/hooks/useTheme";
import { EASING } from "@/constants/motion";

interface SplashViewProps {
  onComplete: () => void;
}

const SPLASH_DURATION_MS = 2500;
const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

const OUTER_SIZE = 144;
const OUTER_R = 70;
const OUTER_C = 2 * Math.PI * OUTER_R;
const OUTER_DASH = OUTER_C * 0.75;
const OUTER_GAP = OUTER_C * 0.25;

const INNER_SIZE = 128;
const INNER_R = 62;
const INNER_C = 2 * Math.PI * INNER_R;
const INNER_DASH = INNER_C * 0.75;
const INNER_GAP = INNER_C * 0.25;

export default function SplashView({ onComplete }: SplashViewProps) {
  const { colors } = useTheme();
  const logoOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.92);
  const textOpacity = useSharedValue(0);
  const privacyOpacity = useSharedValue(0);
  const glowOpacity = useSharedValue(0.5);
  const outerArcRotation = useSharedValue(0);
  const innerArcRotation = useSharedValue(0);

  useEffect(() => {
    logoOpacity.value = withTiming(1, {
      duration: 800,
      easing: EASING.standard,
    });
    logoScale.value = withTiming(1, {
      duration: 800,
      easing: EASING.standard,
    });
    textOpacity.value = withDelay(
      400,
      withTiming(1, { duration: 600, easing: EASING.standard }),
    );
    privacyOpacity.value = withDelay(
      900,
      withTiming(1, { duration: 600, easing: EASING.standard }),
    );

    glowOpacity.value = withRepeat(
      withSequence(
        withTiming(1.0, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.5, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );

    outerArcRotation.value = withRepeat(
      withTiming(360, { duration: 8000, easing: EASING.linear }),
      -1,
      false,
    );
    innerArcRotation.value = withRepeat(
      withTiming(-360, { duration: 10000, easing: EASING.linear }),
      -1,
      false,
    );

    const timer = setTimeout(onComplete, SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, [
    onComplete,
    logoOpacity,
    logoScale,
    textOpacity,
    privacyOpacity,
    glowOpacity,
    outerArcRotation,
    innerArcRotation,
  ]);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));
  const textStyle = useAnimatedStyle(() => ({ opacity: textOpacity.value }));
  const privacyStyle = useAnimatedStyle(() => ({
    opacity: privacyOpacity.value,
  }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: glowOpacity.value }));

  const outerArcStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ rotate: `${outerArcRotation.value}deg` }],
  }));
  const innerArcStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ rotate: `${innerArcRotation.value}deg` }],
  }));

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bgBase,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Ambient radial gradient — atmospheric depth */}
      <Svg
        pointerEvents="none"
        style={{ position: "absolute", top: 0, left: 0 }}
        width={SCREEN_W}
        height={SCREEN_H}
      >
        <Defs>
          <RadialGradient
            id="primaryGlow"
            cx={SCREEN_W * 0.5}
            cy={SCREEN_H * 0.33}
            rx={SCREEN_W * 0.4}
            ry={SCREEN_W * 0.4}
            fx={SCREEN_W * 0.5}
            fy={SCREEN_H * 0.33}
            gradientUnits="userSpaceOnUse"
          >
            <Stop
              offset="0"
              stopColor={colors.accentPrimary}
              stopOpacity={0.08}
            />
            <Stop
              offset="1"
              stopColor={colors.accentPrimary}
              stopOpacity={0}
            />
          </RadialGradient>
          <RadialGradient
            id="warmGlow"
            cx={SCREEN_W * 0.7}
            cy={SCREEN_H * 0.75}
            rx={SCREEN_W * 0.35}
            ry={SCREEN_W * 0.35}
            fx={SCREEN_W * 0.7}
            fy={SCREEN_H * 0.75}
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0" stopColor={colors.accentWarm} stopOpacity={0.05} />
            <Stop offset="1" stopColor={colors.accentWarm} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={SCREEN_W} height={SCREEN_H} fill="url(#primaryGlow)" />
        <Rect width={SCREEN_W} height={SCREEN_H} fill="url(#warmGlow)" />
      </Svg>

      <View className="items-center" style={{ gap: 24 }}>
        <View
          style={{
            width: OUTER_SIZE,
            height: OUTER_SIZE,
            alignItems: "center",
            justifyContent: "center",
            overflow: "visible",
          }}
        >
          {/* Breathing glow — soft radial halo, centered on centerpiece, behind arcs */}
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: "absolute",
                width: 320,
                height: 320,
                top: (OUTER_SIZE - 320) / 2,
                left: (OUTER_SIZE - 320) / 2,
              },
              glowStyle,
            ]}
          >
            <Svg width={320} height={320}>
              <Defs>
                <RadialGradient
                  id="breathingGlow"
                  cx={160}
                  cy={160}
                  rx={150}
                  ry={150}
                  fx={160}
                  fy={160}
                  gradientUnits="userSpaceOnUse"
                >
                  <Stop
                    offset="0"
                    stopColor={colors.accentPrimary}
                    stopOpacity={0.35}
                  />
                  <Stop
                    offset="1"
                    stopColor={colors.accentPrimary}
                    stopOpacity={0}
                  />
                </RadialGradient>
              </Defs>
              <Circle cx={160} cy={160} r={150} fill="url(#breathingGlow)" />
            </Svg>
          </Animated.View>

          {/* Outer arc — accent-primary, slow clockwise, slightly offset up */}
          <Animated.View
            pointerEvents="none"
            style={[
              outerArcStyle,
              {
                position: "absolute",
                width: OUTER_SIZE,
                height: OUTER_SIZE,
              },
            ]}
          >
            <Svg width={OUTER_SIZE} height={OUTER_SIZE}>
              <Circle
                cx={OUTER_SIZE / 2}
                cy={OUTER_SIZE / 2}
                r={OUTER_R}
                stroke={colors.accentPrimary}
                strokeWidth={2}
                fill="none"
                strokeDasharray={`${OUTER_DASH} ${OUTER_GAP}`}
                strokeLinecap="round"
              />
            </Svg>
          </Animated.View>

          {/* Inner arc — accent-warm, slower counter-clockwise, slightly offset down */}
          <Animated.View
            pointerEvents="none"
            style={[
              innerArcStyle,
              {
                position: "absolute",
                width: INNER_SIZE,
                height: INNER_SIZE,
                top: (OUTER_SIZE - INNER_SIZE) / 2,
                left: (OUTER_SIZE - INNER_SIZE) / 2,
              },
            ]}
          >
            <Svg width={INNER_SIZE} height={INNER_SIZE}>
              <Circle
                cx={INNER_SIZE / 2}
                cy={INNER_SIZE / 2}
                r={INNER_R}
                stroke={colors.accentWarm}
                strokeWidth={2}
                fill="none"
                strokeDasharray={`${INNER_DASH} ${INNER_GAP}`}
                strokeLinecap="round"
              />
            </Svg>
          </Animated.View>

          {/* Centerpiece */}
          <Animated.View
            style={[
              logoStyle,
              {
                width: 96,
                height: 96,
                borderRadius: 48,
                backgroundColor: colors.bgSurface2,
                borderWidth: 1,
                borderColor: colors.bgElevated,
                alignItems: "center",
                justifyContent: "center",
              },
            ]}
          >
            <View
              style={{
                width: 36,
                height: 36,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Moon size={32} color={colors.accentWarm} strokeWidth={1.75} />
              <View
                style={{
                  position: "absolute",
                  right: -4,
                  bottom: -4,
                  transform: [{ rotate: "12deg" }],
                }}
              >
                <Leaf
                  size={16}
                  color={colors.accentPrimary}
                  strokeWidth={1.75}
                />
              </View>
            </View>
          </Animated.View>
        </View>

        <Animated.View style={[textStyle, { alignItems: "center" }]}>
          <Text
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 40,
              lineHeight: 48,
              color: colors.textHigh,
              letterSpacing: -0.5,
            }}
          >
            Antar
          </Text>
          <Text
            style={{
              fontFamily: "Inter_600SemiBold",
              fontSize: 14,
              lineHeight: 20,
              color: colors.accentPrimary,
              marginTop: 6,
            }}
          >
            the space within
          </Text>
        </Animated.View>
      </View>

      <Animated.View
        style={[privacyStyle, { position: "absolute", bottom: 48 }]}
      >
        <Text
          style={{
            fontFamily: "Inter_400Regular",
            fontSize: 13,
            lineHeight: 18,
            color: colors.textLow,
          }}
        >
          Your journal stays private.
        </Text>
      </Animated.View>
    </View>
  );
}
