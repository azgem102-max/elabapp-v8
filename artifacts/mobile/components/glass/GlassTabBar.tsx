import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  ViewStyle,
  useColorScheme,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  glassBlur,
  glassColors,
  glassRadius,
  glassShadow,
  glassSpacing,
  glassSpring,
  getSportGlassTheme,
  defaultSportTheme,
} from "@/constants/glassTheme";
import type { SportType } from "@/context/AppContext";
import { useActiveSport } from "@/context/SportFilterContext";

interface GlassTabBarRoute {
  key: string;
  name: string;
  params?: Readonly<object | undefined>;
}

interface GlassTabBarProps {
  state: {
    index: number;
    routes: ReadonlyArray<GlassTabBarRoute>;
  };
  descriptors: Record<
    string,
    {
      options: {
        tabBarIcon?: (props: {
          focused: boolean;
          color: string;
          size: number;
        }) => React.ReactNode;
        [key: string]: unknown;
      };
    }
  >;
  navigation: {
    emit: (event: Record<string, unknown>) => { defaultPrevented: boolean };
    navigate: (...args: unknown[]) => void;
  };
  sport?: SportType;
  [key: string]: unknown;
}

const FLOAT_MARGIN = glassSpacing.md;
const TAB_BAR_HEIGHT = 60;

export function GlassTabBar({
  state,
  descriptors,
  navigation,
  sport,
}: GlassTabBarProps) {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === "dark";
  const isWeb = Platform.OS === "web";

  const { activeSport } = useActiveSport();
  const resolvedSport = sport ?? activeSport ?? null;
  const sportTheme = resolvedSport
    ? getSportGlassTheme(resolvedSport)
    : defaultSportTheme;

  return (
    <View
      style={[
        styles.floatingContainer,
        { bottom: Math.max(insets.bottom, FLOAT_MARGIN) },
        glassShadow.medium,
      ]}
    >
      {isWeb ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            styles.barRadius,
            {
              backgroundColor: isDark
                ? glassColors.black[60]
                : glassColors.white[70],
              backdropFilter: `blur(${glassBlur.ultraHeavy}px)`,
              WebkitBackdropFilter: `blur(${glassBlur.ultraHeavy}px)`,
            } as ViewStyle,
          ]}
        />
      ) : (
        <BlurView
          intensity={glassBlur.ultraHeavy}
          tint={isDark ? "dark" : "light"}
          experimentalBlurMethod={Platform.OS === "ios" ? "none" : "dimezisBlurView"}
          style={[
            StyleSheet.absoluteFill,
            styles.barRadius,
            {
              backgroundColor: isDark
                ? glassColors.black[50]
                : glassColors.white[60],
            },
          ]}
        />
      )}
      <View style={styles.specularTop} />
      <View style={styles.borderOverlay} />
      <View style={styles.tabRow}>
        {state.routes.map((route: GlassTabBarRoute, index: number) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          return (
            <GlassTabItem
              key={route.key}
              focused={isFocused}
              onPress={onPress}
              icon={options.tabBarIcon}
              isDark={isDark}
              gradientStart={sportTheme.gradientStart}
              gradientEnd={sportTheme.gradientEnd}
            />
          );
        })}
      </View>
    </View>
  );
}

interface GlassTabItemProps {
  focused: boolean;
  onPress: () => void;
  icon:
    | ((props: {
        focused: boolean;
        color: string;
        size: number;
      }) => React.ReactNode)
    | undefined;
  isDark: boolean;
  gradientStart: string;
  gradientEnd: string;
}

function GlassTabItem({
  focused,
  onPress,
  icon,
  isDark,
  gradientStart,
  gradientEnd,
}: GlassTabItemProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.9, glassSpring.snappy);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, glassSpring.bouncy);
  };

  const activeColor = isDark ? "#FBFBE2" : "#212529";
  const inactiveColor = isDark
    ? "rgba(251,251,226,0.45)"
    : "rgba(33,37,41,0.45)";

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.tabItem}
    >
      <Animated.View style={[styles.tabIconWrap, animatedStyle]}>
        {focused && (
          <LinearGradient
            colors={[gradientStart, gradientEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.activePill}
          />
        )}
        {icon?.({
          focused,
          color: focused ? activeColor : inactiveColor,
          size: 24,
        })}
        {focused && (
          <View
            style={[styles.activeDot, { backgroundColor: activeColor }]}
          />
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  floatingContainer: {
    position: "absolute",
    start: FLOAT_MARGIN,
    end: FLOAT_MARGIN,
    height: TAB_BAR_HEIGHT,
    borderRadius: glassRadius.xxl,
    overflow: "hidden",
  },
  barRadius: {
    borderRadius: glassRadius.xxl,
    overflow: "hidden",
  },
  specularTop: {
    position: "absolute",
    top: 0,
    start: glassSpacing.md,
    end: glassSpacing.md,
    height: 1,
    backgroundColor: glassColors.white[30],
    zIndex: 2,
  },
  borderOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: glassRadius.xxl,
    zIndex: 1,
  },
  tabRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: glassSpacing.xs,
    zIndex: 3,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
  },
  tabIconWrap: {
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    width: 48,
    height: 40,
  },
  activePill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: glassRadius.md,
    opacity: 0.2,
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    position: "absolute",
    bottom: -2,
  },
});
