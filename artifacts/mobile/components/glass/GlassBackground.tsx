import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Dimensions, StyleSheet, View, useColorScheme } from "react-native";

import { defaultBackground, getSportGlassTheme } from "@/constants/glassTheme";
import { useActiveSport } from "@/context/SportFilterContext";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");
const RADIAL_SIZE = Math.max(SCREEN_W, SCREEN_H) * 0.8;

interface GlassBackgroundProps {
  children: React.ReactNode;
}

export function GlassBackground({ children }: GlassBackgroundProps) {
  const isDark = useColorScheme() === "dark";
  const { activeSport } = useActiveSport();

  const sportTheme = activeSport ? getSportGlassTheme(activeSport) : null;

  const baseColors = sportTheme
    ? sportTheme.backgroundGradient
    : ([...defaultBackground.gradientColors] as [string, string, string]);

  const darkColors: [string, string, string] = [
    "rgba(33, 37, 41, 1)",
    "rgba(40, 44, 48, 1)",
    "rgba(33, 37, 41, 1)",
  ];

  const radialColor = sportTheme
    ? sportTheme.glassColor.replace(/[\d.]+\)$/, "0.12)")
    : "rgba(251, 251, 226, 0.08)";

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={isDark ? darkColors : baseColors}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.radialCenter}>
        <LinearGradient
          colors={[
            isDark ? "rgba(80,80,80,0.08)" : radialColor,
            "transparent",
          ]}
          start={{ x: 0.5, y: 0.5 }}
          end={{ x: 1, y: 1 }}
          style={styles.radialGlow}
        />
      </View>

      <View style={[StyleSheet.absoluteFill, styles.noiseOverlay]} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: "relative",
  },
  radialCenter: {
    position: "absolute",
    top: SCREEN_H * 0.15,
    start: (SCREEN_W - RADIAL_SIZE) / 2,
    width: RADIAL_SIZE,
    height: RADIAL_SIZE,
    borderRadius: RADIAL_SIZE / 2,
    overflow: "hidden",
  },
  radialGlow: {
    width: "100%",
    height: "100%",
    borderRadius: RADIAL_SIZE / 2,
  },
  noiseOverlay: {
    backgroundColor: "rgba(128, 128, 128, 0.015)",
  },
});
