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
  glassSpring,
} from "@/constants/glassTheme";
import { typography } from "@/constants/typography";
import { useGlassRipple, GlassRippleOverlay } from "./glass/GlassRipple";

interface SportGradientButtonProps {
  label: string;
  gradientStart: string;
  gradientEnd: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function SportGradientButton({
  label,
  gradientStart,
  gradientEnd,
  onPress,
  disabled = false,
  loading = false,
  style,
}: SportGradientButtonProps) {
  const scale = useSharedValue(1);
  const glowOpacity = useSharedValue(0);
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
        colors={[gradientStart, gradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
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
            experimentalBlurMethod="dimezisBlurView"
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
          <Text style={styles.label}>{label}</Text>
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
    paddingVertical: 14,
    paddingHorizontal: 28,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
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
    left: "10%",
    right: "10%",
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
