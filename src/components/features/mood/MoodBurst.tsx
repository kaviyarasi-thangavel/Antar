import { useEffect, useMemo } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

interface MoodBurstProps {
  /** The mood's color (hex). All particles share it. */
  color: string;
  /** true → celebratory pop (positive moods); false → soft drift (hard moods). */
  celebratory: boolean;
  onDone: () => void;
  /**
   * Emit origin, in the coordinate space of the burst's positioned parent —
   * the center of the tapped tile. When omitted, the burst falls back to
   * centering itself in its parent (legacy behavior).
   */
  originX?: number;
  originY?: number;
}

// Capped low for low-end Android. One shared value drives every particle, so
// the cost is N small Views + N worklets on the UI thread for one short pass.
const CELEBRATORY_COUNT = 14;
const SOFT_COUNT = 8;

interface Particle {
  angle: number;
  distance: number;
  size: number;
}

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export default function MoodBurst({
  color,
  celebratory,
  onDone,
  originX,
  originY,
}: MoodBurstProps) {
  const progress = useSharedValue(0);
  const duration = celebratory ? 750 : 1500;

  const particles = useMemo<Particle[]>(() => {
    const count = celebratory ? CELEBRATORY_COUNT : SOFT_COUNT;
    return Array.from({ length: count }, () =>
      celebratory
        ? {
            // Upward hemisphere, wider + faster spread.
            angle: rand(-Math.PI * 0.85, -Math.PI * 0.15),
            distance: rand(60, 130),
            size: rand(5, 9),
          }
        : {
            // Full circle, short + slow drift.
            angle: rand(0, Math.PI * 2),
            distance: rand(18, 50),
            size: rand(4, 7),
          },
    );
  }, [celebratory]);

  useEffect(() => {
    progress.value = withTiming(
      1,
      { duration, easing: Easing.out(Easing.quad) },
      (finished) => {
        if (finished) runOnJS(onDone)();
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Anchored: a zero-size point at the tapped tile's center, so the absolutely
  // positioned dots emit from there. Unanchored: full-bleed + centered (legacy).
  const anchored = originX != null && originY != null;

  return (
    <View
      pointerEvents="none"
      style={
        anchored
          ? { position: "absolute", left: originX, top: originY, width: 0, height: 0 }
          : {
              position: "absolute",
              left: 0,
              right: 0,
              top: 0,
              bottom: 0,
              alignItems: "center",
              justifyContent: "center",
            }
      }
    >
      {particles.map((p, i) => (
        <Dot
          key={i}
          particle={p}
          color={color}
          celebratory={celebratory}
          progress={progress}
        />
      ))}
    </View>
  );
}

function Dot({
  particle,
  color,
  celebratory,
  progress,
}: {
  particle: Particle;
  color: string;
  celebratory: boolean;
  progress: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    const t = progress.value;
    const tx = Math.cos(particle.angle) * particle.distance * t;
    let ty: number;
    let opacity: number;
    let scale: number;
    if (celebratory) {
      // Out-and-up, with a little gravity tug, fading as it travels.
      ty = Math.sin(particle.angle) * particle.distance * t + 55 * t * t;
      opacity = 1 - t;
      scale = 0.5 + (1 - t) * 0.6;
    } else {
      // Gentle outward + slight downward drift, low opacity throughout.
      ty = Math.sin(particle.angle) * particle.distance * 0.4 * t + 22 * t;
      opacity = (1 - t) * 0.5;
      scale = 0.4 + t * 0.3;
    }
    return {
      opacity,
      transform: [{ translateX: tx }, { translateY: ty }, { scale }],
    };
  });

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          width: particle.size,
          height: particle.size,
          borderRadius: particle.size / 2,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}
