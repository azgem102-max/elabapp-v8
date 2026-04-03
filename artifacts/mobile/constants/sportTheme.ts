import { Platform, ViewStyle } from "react-native";
import type { SportType } from "@/context/AppContext";

export interface SportGlassConfig {
  glassColor: string;
  blurIntensity: number;
  borderGlow: string;
  backgroundGradient: [string, string, string];
}

export interface SportCardTheme {
  cardBackground: string;
  cardGradientStart: string;
  cardGradientEnd: string;
  badgeBackground: string;
  badgeForeground: string;
  pillBackground: string;
  pillForeground: string;
  infoBackground: string;
  surfaceColor: string;
  primary: string;
  primaryContainer: string;
  containerStyle: ViewStyle;
  glass: SportGlassConfig;
}

const footballTheme: SportCardTheme = {
  primary: "#2E7D32",
  primaryContainer: "#C8E6C9",
  cardBackground: "#E8F5E9",
  cardGradientStart: "#2E7D32",
  cardGradientEnd: "#C8E6C9",
  badgeBackground: "#C8E6C9",
  badgeForeground: "#1B5E20",
  pillBackground: "#E8F5E9",
  pillForeground: "#2E7D32",
  infoBackground: "#F1F8F1",
  surfaceColor: "#E8F5E9",
  containerStyle: Platform.select({
    web: { boxShadow: `0px 4px 32px rgba(46, 125, 50, 0.05), 0px 1px 4px rgba(46, 125, 50, 0.05)` },
    default: {
      shadowColor: "rgba(46, 125, 50, 1)",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.05,
      shadowRadius: 32,
      elevation: 4,
    },
  }) as ViewStyle,
  glass: {
    glassColor: "rgba(46, 125, 50, 0.08)",
    blurIntensity: 25,
    borderGlow: "rgba(76, 175, 80, 0.35)",
    backgroundGradient: ["#F1F8E9", "#E8F5E9", "#DCEDC8"],
  },
};

const padelTheme: SportCardTheme = {
  primary: "#0288D1",
  primaryContainer: "#BBDEFB",
  cardBackground: "#E1F5FE",
  cardGradientStart: "#0288D1",
  cardGradientEnd: "#BBDEFB",
  badgeBackground: "#BBDEFB",
  badgeForeground: "#01579B",
  pillBackground: "#E1F5FE",
  pillForeground: "#0288D1",
  infoBackground: "#F0F9FF",
  surfaceColor: "#E1F5FE",
  containerStyle: Platform.select({
    web: {
      boxShadow: `0px 4px 32px rgba(2, 136, 209, 0.05), 0px 1px 4px rgba(2, 136, 209, 0.05)`,
      backdropFilter: "blur(20px)",
    },
    default: {
      shadowColor: "rgba(2, 136, 209, 1)",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.05,
      shadowRadius: 32,
      elevation: 4,
    },
  }) as ViewStyle,
  glass: {
    glassColor: "rgba(2, 136, 209, 0.08)",
    blurIntensity: 25,
    borderGlow: "rgba(41, 182, 246, 0.35)",
    backgroundGradient: ["#E1F5FE", "#B3E5FC", "#E0F7FA"],
  },
};

const tennisTheme: SportCardTheme = {
  primary: "#EF6C00",
  primaryContainer: "#FFE0B2",
  cardBackground: "#FFF3E0",
  cardGradientStart: "#EF6C00",
  cardGradientEnd: "#FFE0B2",
  badgeBackground: "#FFE0B2",
  badgeForeground: "#E65100",
  pillBackground: "#FFF3E0",
  pillForeground: "#EF6C00",
  infoBackground: "#FFF8F0",
  surfaceColor: "#FFF3E0",
  containerStyle: Platform.select({
    web: { boxShadow: `0px 4px 32px rgba(239, 108, 0, 0.05), 0px 1px 4px rgba(239, 108, 0, 0.05)` },
    default: {
      shadowColor: "rgba(239, 108, 0, 1)",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.05,
      shadowRadius: 32,
      elevation: 4,
    },
  }) as ViewStyle,
  glass: {
    glassColor: "rgba(239, 108, 0, 0.08)",
    blurIntensity: 25,
    borderGlow: "rgba(255, 152, 0, 0.35)",
    backgroundGradient: ["#FFF3E0", "#FFE0B2", "#FFF8E1"],
  },
};

const themes: Record<SportType, SportCardTheme> = {
  football: footballTheme,
  padel: padelTheme,
  tennis: tennisTheme,
};

export function getSportTheme(sport: SportType): SportCardTheme {
  return themes[sport];
}
