import { Dimensions, Platform, ViewStyle } from "react-native";
import type { SportType } from "@/context/AppContext";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export const glassColors = {
  white: {
    5: "rgba(255, 255, 255, 0.05)",
    10: "rgba(255, 255, 255, 0.10)",
    15: "rgba(255, 255, 255, 0.15)",
    20: "rgba(255, 255, 255, 0.20)",
    30: "rgba(255, 255, 255, 0.30)",
    40: "rgba(255, 255, 255, 0.40)",
    50: "rgba(255, 255, 255, 0.50)",
    60: "rgba(255, 255, 255, 0.60)",
    70: "rgba(255, 255, 255, 0.70)",
    80: "rgba(255, 255, 255, 0.80)",
    90: "rgba(255, 255, 255, 0.90)",
  },
  black: {
    5: "rgba(0, 0, 0, 0.05)",
    10: "rgba(0, 0, 0, 0.10)",
    15: "rgba(0, 0, 0, 0.15)",
    20: "rgba(0, 0, 0, 0.20)",
    30: "rgba(0, 0, 0, 0.30)",
    40: "rgba(0, 0, 0, 0.40)",
    50: "rgba(0, 0, 0, 0.50)",
    60: "rgba(0, 0, 0, 0.60)",
    70: "rgba(0, 0, 0, 0.70)",
  },
};

export const glassBlur = {
  light: 10,
  medium: 25,
  heavy: 50,
  ultraHeavy: 80,
};

export const glassBorder = {
  light: {
    borderWidth: 1,
    borderColor: glassColors.white[20],
  },
  medium: {
    borderWidth: 1,
    borderColor: glassColors.white[30],
  },
  heavy: {
    borderWidth: 1.5,
    borderColor: glassColors.white[40],
  },
  specular: {
    borderWidth: 1,
    borderColor: glassColors.white[50],
  },
};

export const glassShadow = {
  soft: Platform.select({
    web: { boxShadow: "0px 4px 24px rgba(0, 0, 0, 0.08), 0px 1px 4px rgba(0, 0, 0, 0.04)" },
    default: {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 24,
      elevation: 4,
    },
  }) as ViewStyle,
  medium: Platform.select({
    web: { boxShadow: "0px 8px 32px rgba(0, 0, 0, 0.12), 0px 2px 8px rgba(0, 0, 0, 0.06)" },
    default: {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 32,
      elevation: 8,
    },
  }) as ViewStyle,
  heavy: Platform.select({
    web: { boxShadow: "0px 12px 48px rgba(0, 0, 0, 0.16), 0px 4px 12px rgba(0, 0, 0, 0.08)" },
    default: {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.16,
      shadowRadius: 48,
      elevation: 12,
    },
  }) as ViewStyle,
  glow: (color: string) =>
    Platform.select({
      web: { boxShadow: `0px 0px 20px ${color}` },
      default: {
        shadowColor: color,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.4,
        shadowRadius: 20,
        elevation: 6,
      },
    }) as ViewStyle,
};

export const glassSpring = {
  snappy: { damping: 20, stiffness: 300, mass: 0.8 },
  gentle: { damping: 15, stiffness: 150, mass: 1 },
  bouncy: { damping: 12, stiffness: 200, mass: 0.6 },
  liquid: { damping: 18, stiffness: 120, mass: 1.2 },
};

export const glassRadius = {
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 28,
  pill: 100,
};

/**
 * Responsive spacing scale.
 * Scales slightly on narrow screens (iPhone SE ≈ 320pt wide)
 * and larger screens (iPad ≥ 768pt wide).
 */
const isNarrow = SCREEN_WIDTH < 360;
const isWide = SCREEN_WIDTH >= 768;
const scaleFactor = isNarrow ? 0.85 : isWide ? 1.15 : 1;

function sp(base: number): number {
  return Math.round(base * scaleFactor);
}

export const glassSpacing = {
  xxs: sp(4),
  xs: sp(8),
  sm: sp(12),
  md: sp(16),
  lg: sp(20),
  xl: sp(24),
  xxl: sp(32),
  xxxl: sp(48),
  screenH: sp(20),
  screenV: sp(16),
  cardPadding: sp(16),
  cardPaddingLg: sp(20),
  sectionGap: sp(24),
  itemGap: sp(12),
};

/**
 * Animation duration constants (milliseconds).
 */
export const glassDuration = {
  instant: 100,
  fast: 150,
  normal: 250,
  slow: 400,
  verySlow: 600,
};

export interface SportGlassTheme {
  glassColor: string;
  glassTint: string;
  blurIntensity: number;
  borderGlow: string;
  gradientStart: string;
  gradientEnd: string;
  backgroundGradient: [string, string, string];
  primary: string;
}

const footballGlass: SportGlassTheme = {
  glassColor: "rgba(46, 125, 50, 0.08)",
  glassTint: "rgba(46, 125, 50, 0.12)",
  blurIntensity: 25,
  borderGlow: "rgba(76, 175, 80, 0.35)",
  gradientStart: "#2E7D32",
  gradientEnd: "#66BB6A",
  backgroundGradient: ["#F1F8E9", "#E8F5E9", "#DCEDC8"],
  primary: "#2E7D32",
};

const padelGlass: SportGlassTheme = {
  glassColor: "rgba(2, 136, 209, 0.08)",
  glassTint: "rgba(2, 136, 209, 0.12)",
  blurIntensity: 25,
  borderGlow: "rgba(41, 182, 246, 0.35)",
  gradientStart: "#0288D1",
  gradientEnd: "#4FC3F7",
  backgroundGradient: ["#E1F5FE", "#B3E5FC", "#E0F7FA"],
  primary: "#0288D1",
};

const tennisGlass: SportGlassTheme = {
  glassColor: "rgba(239, 108, 0, 0.08)",
  glassTint: "rgba(239, 108, 0, 0.12)",
  blurIntensity: 25,
  borderGlow: "rgba(255, 152, 0, 0.35)",
  gradientStart: "#EF6C00",
  gradientEnd: "#FFB74D",
  backgroundGradient: ["#FFF3E0", "#FFE0B2", "#FFF8E1"],
  primary: "#EF6C00",
};

const sportGlassThemes: Record<SportType, SportGlassTheme> = {
  football: footballGlass,
  padel: padelGlass,
  tennis: tennisGlass,
};

export function getSportGlassTheme(sport: SportType): SportGlassTheme {
  return sportGlassThemes[sport];
}

export const defaultBackground = {
  gradientColors: ["#F5F5DC", "#FBFBE2", "#F0EDDA"] as const,
};

export const defaultSportTheme: SportGlassTheme = footballGlass;
