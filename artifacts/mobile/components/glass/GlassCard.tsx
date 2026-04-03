import { BlurView } from "expo-blur";
import React from "react";
import { Platform, StyleSheet, View, ViewStyle } from "react-native";

import {
  glassBlur,
  glassColors,
  glassRadius,
  glassShadow,
  glassSpacing,
  getSportGlassTheme,
} from "@/constants/glassTheme";
import type { SportType } from "@/context/AppContext";

export type GlassVariant = "light" | "medium" | "dark" | "sport";

interface GlassCardProps {
  children: React.ReactNode;
  variant?: GlassVariant;
  sport?: SportType;
  style?: ViewStyle;
  borderless?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
}

const variantConfig = {
  light: {
    bg: glassColors.white[60],
    intensity: glassBlur.light,
    shadow: glassShadow.soft,
    tint: "light" as const,
  },
  medium: {
    bg: glassColors.white[50],
    intensity: glassBlur.medium,
    shadow: glassShadow.medium,
    tint: "light" as const,
  },
  dark: {
    bg: glassColors.black[30],
    intensity: glassBlur.heavy,
    shadow: glassShadow.medium,
    tint: "dark" as const,
  },
  sport: {
    bg: glassColors.white[50],
    intensity: glassBlur.medium,
    shadow: glassShadow.soft,
    tint: "light" as const,
  },
};

const paddingMap = {
  none: 0,
  sm: glassSpacing.sm,
  md: glassSpacing.cardPadding,
  lg: glassSpacing.cardPaddingLg,
};

export function GlassCard({
  children,
  variant = "light",
  sport,
  style,
  padding = "md",
}: GlassCardProps) {
  const config = variantConfig[variant];
  const sportTheme = sport ? getSportGlassTheme(sport) : null;

  const cardBg =
    variant === "sport" && sportTheme ? sportTheme.glassColor : config.bg;
  const blurIntensity =
    variant === "sport" && sportTheme
      ? sportTheme.blurIntensity
      : config.intensity;
  const isWeb = Platform.OS === "web";
  const contentPadding = paddingMap[padding];

  return (
    <View
      style={[
        styles.container,
        config.shadow,
        style,
      ]}
    >
      {isWeb ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: cardBg,
              backdropFilter: `blur(${blurIntensity}px)`,
              WebkitBackdropFilter: `blur(${blurIntensity}px)`,
            } as ViewStyle,
          ]}
        />
      ) : (
        <BlurView
          intensity={blurIntensity}
          tint={config.tint}
          experimentalBlurMethod={Platform.OS === "ios" ? "none" : "dimezisBlurView"}
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: cardBg },
          ]}
        />
      )}
      <View style={styles.specularHighlight} />
      <View style={{ padding: contentPadding }}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: glassRadius.lg,
    overflow: "hidden",
    position: "relative",
  },
  specularHighlight: {
    position: "absolute",
    top: 0,
    start: 0,
    end: 0,
    height: 1,
    backgroundColor: glassColors.white[30],
  },
});
