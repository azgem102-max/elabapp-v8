import React from "react";
import { StyleSheet, Text, View, ViewStyle } from "react-native";

import {
  glassColors,
  glassRadius,
  glassSpacing,
  getSportGlassTheme,
} from "@/constants/glassTheme";
import { typography } from "@/constants/typography";
import type { SportType } from "@/context/AppContext";

type BadgeVariant = "default" | "sport" | "success" | "warning" | "error";

interface GlassBadgeProps {
  label: string;
  variant?: BadgeVariant;
  sport?: SportType;
  size?: "sm" | "md";
  style?: ViewStyle;
}

const variantColors: Record<
  Exclude<BadgeVariant, "sport">,
  { bg: string; fg: string; border: string }
> = {
  default: {
    bg: glassColors.white[40],
    fg: "#212529",
    border: glassColors.white[30],
  },
  success: {
    bg: "rgba(46, 125, 50, 0.12)",
    fg: "#2E7D32",
    border: "rgba(46, 125, 50, 0.20)",
  },
  warning: {
    bg: "rgba(239, 108, 0, 0.12)",
    fg: "#EF6C00",
    border: "rgba(239, 108, 0, 0.20)",
  },
  error: {
    bg: "rgba(183, 28, 28, 0.12)",
    fg: "#B71C1C",
    border: "rgba(183, 28, 28, 0.20)",
  },
};

export function GlassBadge({
  label,
  variant = "default",
  sport,
  size = "md",
  style,
}: GlassBadgeProps) {
  let bg: string;
  let fg: string;
  let border: string;

  if (variant === "sport" && sport) {
    const sportTheme = getSportGlassTheme(sport);
    bg = sportTheme.glassColor;
    fg = sportTheme.primary;
    border = sportTheme.borderGlow;
  } else {
    const colors = variantColors[variant === "sport" ? "default" : variant];
    bg = colors.bg;
    fg = colors.fg;
    border = colors.border;
  }

  const isSmall = size === "sm";

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: bg,
          paddingHorizontal: isSmall ? glassSpacing.xs : glassSpacing.sm,
          paddingVertical: isSmall ? glassSpacing.xxs / 2 : glassSpacing.xxs,
        },
        style,
      ]}
    >
      <Text
        style={[
          isSmall ? typography.labelSm : typography.label,
          { color: fg },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: glassRadius.pill,
    alignSelf: "flex-start",
  },
});
