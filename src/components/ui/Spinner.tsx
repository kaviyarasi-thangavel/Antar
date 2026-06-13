import { useEffect } from "react";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import Icon from "@/components/ui/Icon";
import { EASING } from "@/constants/motion";

interface SpinnerProps {
  size?: "xs" | "sm" | "md" | "lg";
  color: string;
}

export default function Spinner({ size = "sm", color }: SpinnerProps) {
  const rotation = useSharedValue(0);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: 900, easing: EASING.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(rotation);
  }, [rotation]);

  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <Animated.View style={style}>
      <Icon name="Loader" size={size} color={color} />
    </Animated.View>
  );
}
