import { BlurView } from "expo-blur";
import React from "react";
import {
  Platform,
  StyleSheet,
  View,
  ViewStyle,
  useColorScheme,
} from "react-native";

import {
  glassBlur,
  glassColors,
  glassRadius,
  glassShadow,
} from "@/constants/glassTheme";

interface GlassScreenHeaderProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

export function GlassScreenHeader({ children, style }: GlassScreenHeaderProps) {
  const isDark = useColorScheme() === "dark";
  const isWeb = Platform.OS === "web";

  return (
    <View style={[styles.container, style]}>
      {isWeb ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: isDark
                ? "rgba(33, 37, 41, 0.60)"
                : "rgba(251, 251, 226, 0.55)",
              backdropFilter: `blur(${glassBlur.medium}px)`,
              WebkitBackdropFilter: `blur(${glassBlur.medium}px)`,
            } as ViewStyle,
          ]}
        />
      ) : (
        <BlurView
          intensity={glassBlur.medium}
          tint={isDark ? "dark" : "light"}
          experimentalBlurMethod={Platform.OS === "ios" ? "none" : "dimezisBlurView"}
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: isDark
                ? "rgba(33, 37, 41, 0.50)"
                : "rgba(251, 251, 226, 0.45)",
            },
          ]}
        />
      )}
      {children}
      <View style={styles.bottomBorder} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "relative",
    overflow: "hidden",
    borderBottomStartRadius: glassRadius.lg,
    borderBottomEndRadius: glassRadius.lg,
    ...glassShadow.soft,
  },
  bottomBorder: {
    position: "absolute",
    bottom: 0,
    start: 0,
    end: 0,
    height: 1,
    backgroundColor: glassColors.white[10],
  },
});
