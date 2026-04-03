import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import {
  glassBlur,
  glassColors,
  glassRadius,
  glassShadow,
  glassSpacing,
  glassSpring,
  getSportGlassTheme,
} from "@/constants/glassTheme";
import { typography } from "@/constants/typography";
import type { SportType } from "@/context/AppContext";
import { useGlassRipple, GlassRippleOverlay } from "./GlassRipple";

interface GlassButtonProps {
  label: string;
  sport: SportType;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  size?: "sm" | "md" | "lg";
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const sizeConfig = {
  sm: {
    paddingVertical: glassSpacing.xs,
    paddingHorizontal: glassSpacing.lg,
    minHeight: 40,
  },
  md: {
    paddingVertical: glassSpacing.sm,
    paddingHorizontal: glassSpacing.xl,
    minHeight: 52,
  },
  lg: {
    paddingVertical: glassSpacing.md + 2,
    paddingHorizontal: glassSpacing.xxl + 4,
    minHeight: 60,
  },
};

export function GlassButton({
  label,
  sport,
  onPress,
  disabled = false,
  loading = false,
  style,
  size = "md",
}: GlassButtonProps) {
  const scale = useSharedValue(1);
  const glowOpacity = useSharedValue(0);
  const sportTheme = getSportGlassTheme(sport);
  const { triggerRipple, rippleStyle } = useGlassRipple(glassColors.white[30]);

  const handlePressIn = useCallback(() => {
    scale.value = withSpring(0.95, glassSpring.snappy);
    glowOpacity.value = withSpring(1, glassSpring.gentle);
    triggerRipple();
  }, [scale, glowOpacity, triggerRipple]);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1, glassSpring.bouncy);
    glowOpacity.value = withSpring(0, glassSpring.gentle);
  }, [scale, glowOpacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const glowAnimatedStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const sizeStyle = sizeConfig[size];
  const isWeb = Platform.OS === "web";

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled || loading}
      style={[
        styles.wrapper,
        animatedStyle,
        (disabled || loading) && styles.disabled,
        style,
      ]}
    >
      <LinearGradient
        colors={[sportTheme.gradientStart, sportTheme.gradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.gradient, sizeStyle]}
      >
        {isWeb ? (
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: glassColors.white[15],
                backdropFilter: `blur(${glassBlur.light}px)`,
                WebkitBackdropFilter: `blur(${glassBlur.light}px)`,
              } as ViewStyle,
            ]}
          />
        ) : (
          <BlurView
            intensity={glassBlur.light}
            tint="light"
            experimentalBlurMethod={Platform.OS === "ios" ? "none" : "dimezisBlurView"}
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: glassColors.white[10] },
            ]}
          />
        )}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.glowOverlay,
            glowAnimatedStyle,
          ]}
        />
        <GlassRippleOverlay rippleStyle={rippleStyle} />
        <View style={styles.specularTop} />
        {loading ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Text style={styles.label} numberOfLines={1}>{label}</Text>
        )}
      </LinearGradient>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: glassRadius.pill,
    overflow: "hidden",
    ...glassShadow.soft,
  },
  gradient: {
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
  },
  glowOverlay: {
    backgroundColor: glassColors.white[20],
    borderRadius: glassRadius.pill,
  },
  specularTop: {
    position: "absolute",
    top: 0,
    start: "10%",
    end: "10%",
    height: 1,
    backgroundColor: glassColors.white[40],
  },
  label: {
    ...typography.bodyLg,
    color: "#FFFFFF",
    textAlign: "center",
  },
  disabled: {
    opacity: 0.5,
  },
});
