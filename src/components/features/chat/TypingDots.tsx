import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

interface TypingDotsProps {
  color: string;
  size?: number;
}

const PULSE_DURATION = 500;
const PULSE_GAP = 150;

export default function TypingDots({ color, size = 6 }: TypingDotsProps) {
  const a = useSharedValue(0.3);
  const b = useSharedValue(0.3);
  const c = useSharedValue(0.3);

  useEffect(() => {
    const loop = (delay: number) =>
      withDelay(
        delay,
        withRepeat(
          withTiming(1, {
            duration: PULSE_DURATION,
            easing: Easing.inOut(Easing.ease),
          }),
          -1,
          true,
        ),
      );
    a.value = loop(0);
    b.value = loop(PULSE_GAP);
    c.value = loop(PULSE_GAP * 2);
    return () => {
      cancelAnimation(a);
      cancelAnimation(b);
      cancelAnimation(c);
    };
  }, [a, b, c]);

  const dotStyleA = useAnimatedStyle(() => ({ opacity: a.value }));
  const dotStyleB = useAnimatedStyle(() => ({ opacity: b.value }));
  const dotStyleC = useAnimatedStyle(() => ({ opacity: c.value }));

  const baseDot = {
    width: size,
    height: size,
    borderRadius: size / 2,
    backgroundColor: color,
  };

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
      <Animated.View style={[baseDot, dotStyleA]} />
      <Animated.View style={[baseDot, dotStyleB]} />
      <Animated.View style={[baseDot, dotStyleC]} />
    </View>
  );
}
