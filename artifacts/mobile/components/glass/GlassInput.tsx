import { BlurView } from "expo-blur";
import React, { useCallback } from "react";
import {
  I18nManager,
  Platform,
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
  useColorScheme,
} from "react-native";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import {
  glassBlur,
  glassColors,
  glassRadius,
  glassSpacing,
  glassSpring,
  getSportGlassTheme,
} from "@/constants/glassTheme";
import { typography } from "@/constants/typography";
import type { SportType } from "@/context/AppContext";

interface GlassInputProps extends TextInputProps {
  sport?: SportType;
  label?: string;
}

const AnimatedView = Animated.createAnimatedComponent(View);

export function GlassInput({
  sport = "football",
  label,
  onFocus,
  onBlur,
  value,
  placeholder,
  ...rest
}: GlassInputProps) {
  const isDark = useColorScheme() === "dark";
  const isWeb = Platform.OS === "web";
  const sportTheme = getSportGlassTheme(sport);
  const isRTL = I18nManager.isRTL;

  const focusProgress = useSharedValue(0);
  const labelPosition = useSharedValue(value ? 1 : 0);

  const handleFocus = useCallback(
    (e: Parameters<NonNullable<TextInputProps["onFocus"]>>[0]) => {
      focusProgress.value = withSpring(1, glassSpring.gentle);
      labelPosition.value = withSpring(1, glassSpring.gentle);
      onFocus?.(e);
    },
    [focusProgress, labelPosition, onFocus]
  );

  const handleBlur = useCallback(
    (e: Parameters<NonNullable<TextInputProps["onBlur"]>>[0]) => {
      focusProgress.value = withSpring(0, glassSpring.gentle);
      if (!value) {
        labelPosition.value = withSpring(0, glassSpring.gentle);
      }
      onBlur?.(e);
    },
    [focusProgress, labelPosition, onBlur, value]
  );

  const sportColor = sportTheme.primary;
  const defaultUnderlineColor = isDark
    ? glassColors.white[20]
    : "rgba(138, 135, 120, 0.3)";

  const underlineStyle = useAnimatedStyle(() => {
    "worklet";
    const isFocused = focusProgress.value > 0.5;
    return {
      borderBottomWidth: isFocused ? 2 : 1,
      borderBottomColor: isFocused ? sportColor : defaultUnderlineColor,
    };
  });

  const labelAnimatedStyle = useAnimatedStyle(() => {
    "worklet";
    return {
      transform: [
        { translateY: interpolate(labelPosition.value, [0, 1], [0, -22]) },
        { scale: interpolate(labelPosition.value, [0, 1], [1, 0.85]) },
      ],
      opacity: interpolate(labelPosition.value, [0, 1], [0.5, 1]),
    };
  });

  const labelColorStyle = useAnimatedStyle(() => {
    "worklet";
    const isFocused = focusProgress.value > 0.5;
    return {
      color: isFocused ? sportColor : isDark ? "#FBFBE2" : "#8A8778",
    };
  });

  return (
    <View>
      <AnimatedView style={[styles.container, underlineStyle]}>
        {isWeb ? (
          <View
            style={[
              StyleSheet.absoluteFill,
              styles.borderRadius,
              {
                backgroundColor: isDark
                  ? glassColors.black[30]
                  : glassColors.white[50],
                backdropFilter: `blur(${glassBlur.light}px)`,
                WebkitBackdropFilter: `blur(${glassBlur.light}px)`,
              } as ViewStyle,
            ]}
          />
        ) : (
          <BlurView
            intensity={glassBlur.light}
            tint={isDark ? "dark" : "light"}
            experimentalBlurMethod={Platform.OS === "ios" ? "none" : "dimezisBlurView"}
            style={[
              StyleSheet.absoluteFill,
              styles.borderRadius,
              {
                backgroundColor: isDark
                  ? glassColors.black[20]
                  : glassColors.white[40],
              },
            ]}
          />
        )}
        {label && (
          <Animated.Text
            style={[
              styles.floatingLabel,
              labelAnimatedStyle,
              labelColorStyle,
              isRTL ? { right: glassSpacing.md } : { left: glassSpacing.md },
            ]}
          >
            {label}
          </Animated.Text>
        )}
        <TextInput
          value={value}
          placeholder={label ? undefined : placeholder}
          placeholderTextColor={
            isDark ? "rgba(251,251,226,0.4)" : "rgba(33,37,41,0.4)"
          }
          onFocus={handleFocus}
          onBlur={handleBlur}
          style={[
            styles.input,
            {
              color: isDark ? "#FBFBE2" : "#212529",
              paddingTop: label ? glassSpacing.lg + 2 : glassSpacing.sm + 2,
              textAlign: isRTL ? "right" : "left",
            },
          ]}
          {...rest}
        />
      </AnimatedView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopStartRadius: glassRadius.md,
    borderTopEndRadius: glassRadius.md,
    overflow: "hidden",
    position: "relative",
    minHeight: 56,
  },
  borderRadius: {
    borderTopStartRadius: glassRadius.md,
    borderTopEndRadius: glassRadius.md,
    overflow: "hidden",
  },
  input: {
    ...typography.body,
    paddingHorizontal: glassSpacing.md,
    paddingBottom: glassSpacing.sm + 2,
    minHeight: 56,
  },
  floatingLabel: {
    ...typography.label,
    position: "absolute",
    top: glassSpacing.md + 2,
    zIndex: 1,
  },
});
