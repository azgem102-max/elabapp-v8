import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import {
  glassColors,
  glassRadius,
  glassSpring,
  getSportGlassTheme,
} from "@/constants/glassTheme";
import type { SportType } from "@/context/AppContext";

interface LiquidProgressBarProps {
  progress: number;
  sport: SportType;
  height?: number;
  showShimmer?: boolean;
}

export function LiquidProgressBar({
  progress,
  sport,
  height = 8,
  showShimmer = true,
}: LiquidProgressBarProps) {
  const sportTheme = getSportGlassTheme(sport);
  const animatedProgress = useSharedValue(0);
  const shimmerX = useSharedValue(-1);

  useEffect(() => {
    animatedProgress.value = withSpring(
      Math.min(Math.max(progress, 0), 1),
      glassSpring.liquid
    );
  }, [progress, animatedProgress]);

  useEffect(() => {
    if (showShimmer) {
      shimmerX.value = withRepeat(
        withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      );
    }
  }, [showShimmer, shimmerX]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${animatedProgress.value * 100}%`,
  }));

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerX.value * 100 }],
    opacity: 0.4 + shimmerX.value * 0.3,
  }));

  return (
    <View style={[styles.track, { height, borderRadius: height / 2 }]}>
      <Animated.View
        style={[
          styles.fill,
          fillStyle,
          { height, borderRadius: height / 2 },
        ]}
      >
        <LinearGradient
          colors={[sportTheme.gradientStart, sportTheme.gradientEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[StyleSheet.absoluteFill, { borderRadius: height / 2 }]}
        />
        {showShimmer && (
          <Animated.View
            style={[
              styles.shimmer,
              shimmerStyle,
              { borderRadius: height / 2 },
            ]}
          />
        )}
        <View
          style={[
            styles.specular,
            {
              height: Math.max(1, height * 0.3),
              borderRadius: height / 2,
            },
          ]}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    backgroundColor: glassColors.black[5],
    overflow: "hidden",
    width: "100%",
  },
  fill: {
    overflow: "hidden",
    position: "relative",
  },
  shimmer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: glassColors.white[30],
  },
  specular: {
    position: "absolute",
    top: 1,
    left: "10%",
    right: "10%",
    backgroundColor: glassColors.white[40],
  },
});
