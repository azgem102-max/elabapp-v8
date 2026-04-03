import { BlurView } from "expo-blur";
import React from "react";
import { Platform, StyleSheet, View, ViewStyle, useColorScheme } from "react-native";

import {
  glassBlur,
  glassColors,
  glassRadius,
  glassShadow,
  glassBorder,
} from "@/constants/glassTheme";

interface SurfaceCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  elevated?: boolean;
}

export function SurfaceCard({ children, style, elevated = false }: SurfaceCardProps) {
  const isDark = useColorScheme() === "dark";
  const isWeb = Platform.OS === "web";

  const shadow = elevated ? glassShadow.medium : glassShadow.soft;
  const border = elevated ? glassBorder.medium : glassBorder.light;
  const blurIntensity = elevated ? glassBlur.medium : glassBlur.light;
  const bg = isDark ? glassColors.black[30] : glassColors.white[60];

  return (
    <View
      style={[
        styles.card,
        shadow,
        border,
        style,
      ]}
    >
      {isWeb ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: bg,
              backdropFilter: `blur(${blurIntensity}px)`,
              WebkitBackdropFilter: `blur(${blurIntensity}px)`,
              borderRadius: glassRadius.lg,
            } as ViewStyle,
          ]}
        />
      ) : (
        <BlurView
          intensity={blurIntensity}
          tint={isDark ? "dark" : "light"}
          experimentalBlurMethod="dimezisBlurView"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: bg, borderRadius: glassRadius.lg, overflow: "hidden" },
          ]}
        />
      )}
      <View style={styles.specularHighlight} />
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: glassRadius.lg,
    overflow: "hidden",
    position: "relative",
  },
  specularHighlight: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: glassColors.white[30],
    zIndex: 1,
  },
  content: {
    padding: 16,
    position: "relative",
    zIndex: 2,
  },
});
