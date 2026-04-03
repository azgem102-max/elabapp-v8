/**
 * Neumorphic shadow presets.
 *
 * These shadows use the on-surface color from the design palette for a
 * soft-depth appearance. The `glassStyle` helper provides a quick glass
 * surface without BlurView (useful for web-only or simple backgrounds).
 *
 * Note: shadow tokens for the glass system live in glassTheme.ts (`glassShadow`).
 * This file adds neumorphic-specific variants (inset, raised) that complement them.
 */

import { Platform } from "react-native";

import { glassColors, glassRadius } from "./glassTheme";

const ON_SURFACE = "rgba(33, 37, 41, 1)";
const SHADOW_SM = "rgba(33, 37, 41, 0.05)";
const SHADOW_MD = "rgba(33, 37, 41, 0.08)";

export const neu = {
  raised: Platform.select({
    web: { boxShadow: `0px 4px 32px ${SHADOW_SM}, 0px 1px 4px ${SHADOW_SM}` },
    default: {
      shadowColor: ON_SURFACE,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.05,
      shadowRadius: 32,
      elevation: 4,
    },
  }) as object,

  raisedSm: Platform.select({
    web: { boxShadow: `0px 2px 16px ${SHADOW_SM}, 0px 1px 2px ${SHADOW_SM}` },
    default: {
      shadowColor: ON_SURFACE,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 16,
      elevation: 2,
    },
  }) as object,

  raisedLg: Platform.select({
    web: { boxShadow: `0px 8px 32px ${SHADOW_MD}, 0px 2px 8px ${SHADOW_SM}` },
    default: {
      shadowColor: ON_SURFACE,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.08,
      shadowRadius: 32,
      elevation: 8,
    },
  }) as object,

  inset: Platform.select({
    web: { boxShadow: `inset 0px 2px 6px rgba(33, 37, 41, 0.05)` },
    default: {
      shadowColor: ON_SURFACE,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 0,
    },
  }) as object,

  insetSm: Platform.select({
    web: { boxShadow: `inset 0px 1px 3px rgba(33, 37, 41, 0.04)` },
    default: {
      shadowColor: ON_SURFACE,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 2,
      elevation: 0,
    },
  }) as object,

  pill: Platform.select({
    web: { boxShadow: `0px 3px 12px ${SHADOW_SM}, 0px 1px 3px ${SHADOW_SM}` },
    default: {
      shadowColor: ON_SURFACE,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.05,
      shadowRadius: 12,
      elevation: 3,
    },
  }) as object,

  /** Frosted glass surface style using shared glass tokens */
  glassStyle: Platform.select({
    web: {
      backgroundColor: glassColors.white[70],
      backdropFilter: "blur(20px)",
      WebkitBackdropFilter: "blur(20px)",
      borderRadius: glassRadius.md,
    },
    default: {
      backgroundColor: glassColors.white[70],
      borderRadius: glassRadius.md,
    },
  }) as object,
};

/** App background base color — shared design token */
export const BG = "#FBFBE2";
