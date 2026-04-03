import { useApp } from "@/context/AppContext";
import { useActiveSport } from "@/context/SportFilterContext";
import { GlassTabBar } from "@/components/glass/GlassTabBar";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { SymbolView } from "expo-symbols";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Platform,
  StyleSheet,
  View,
  useColorScheme,
} from "react-native";

interface AnimatedTabIconProps {
  focused: boolean;
  children: React.ReactNode;
  badgeCount?: number;
}

function AnimatedTabIcon({
  focused,
  children,
  badgeCount,
}: AnimatedTabIconProps) {
  const scaleAnim = useRef(new Animated.Value(focused ? 1.1 : 1)).current;
  const opacityAnim = useRef(new Animated.Value(focused ? 1 : 0.55)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: focused ? 1.1 : 1,
        useNativeDriver: true,
        tension: 200,
        friction: 15,
      }),
      Animated.timing(opacityAnim, {
        toValue: focused ? 1 : 0.55,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  }, [focused]);

  return (
    <View style={styles.tabIconContainer}>
      <Animated.View
        style={{
          transform: [{ scale: scaleAnim }],
          opacity: opacityAnim,
        }}
      >
        {children}
        {badgeCount !== undefined && badgeCount > 0 && (
          <View style={styles.badge}>
            <Animated.Text style={styles.badgeText}>
              {badgeCount > 99 ? "99+" : String(badgeCount)}
            </Animated.Text>
          </View>
        )}
      </Animated.View>
    </View>
  );
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { groups, unreadCount } = useApp();
  const { activeSport } = useActiveSport();
  const myGroupsCount = groups.filter((g) => g.isJoined).length;
  const isDark = colorScheme === "dark";
  const isIOS = Platform.OS === "ios";

  const ACTIVE_COLOR = isDark ? "#FBFBE2" : "#212529";
  const INACTIVE_COLOR = isDark ? "rgba(251,251,226,0.45)" : "rgba(33,37,41,0.45)";

  return (
    <Tabs
      tabBar={(props) => (
          <GlassTabBar
            state={props.state}
            descriptors={props.descriptors as React.ComponentProps<typeof GlassTabBar>["descriptors"]}
            navigation={props.navigation as unknown as React.ComponentProps<typeof GlassTabBar>["navigation"]}
            sport={activeSport ?? "football"}
          />
        )}
        screenOptions={{
          tabBarActiveTintColor: ACTIVE_COLOR,
          tabBarInactiveTintColor: INACTIVE_COLOR,
          headerShown: false,
          tabBarShowLabel: false,
          sceneStyle: { backgroundColor: "transparent" },
        }}
      >
        <Tabs.Screen
          name="profile"
          options={{
            title: "حسابي",
            tabBarIcon: ({ color, focused }) => (
              <AnimatedTabIcon focused={focused}>
                {isIOS ? (
                  <SymbolView
                    name={focused ? "person.fill" : "person"}
                    tintColor={color}
                    size={24}
                  />
                ) : (
                  <Ionicons
                    name={focused ? "person" : "person-outline"}
                    size={24}
                    color={color}
                  />
                )}
              </AnimatedTabIcon>
            ),
          }}
        />
        <Tabs.Screen
          name="groups"
          options={{
            title: "المجموعات",
            tabBarIcon: ({ color, focused }) => (
              <AnimatedTabIcon focused={focused} badgeCount={myGroupsCount}>
                {isIOS ? (
                  <SymbolView
                    name={focused ? "person.3.fill" : "person.3"}
                    tintColor={color}
                    size={24}
                  />
                ) : (
                  <Ionicons
                    name={focused ? "people" : "people-outline"}
                    size={24}
                    color={color}
                  />
                )}
              </AnimatedTabIcon>
            ),
          }}
        />
        <Tabs.Screen
          name="my-matches"
          options={{
            title: "مبارياتي",
            tabBarIcon: ({ color, focused }) => (
              <AnimatedTabIcon focused={focused}>
                <Ionicons
                  name={focused ? "football" : "football-outline"}
                  size={24}
                  color={color}
                />
              </AnimatedTabIcon>
            ),
          }}
        />
        <Tabs.Screen
          name="explore"
          options={{
            title: "استكشاف",
            tabBarIcon: ({ color, focused }) => (
              <AnimatedTabIcon focused={focused}>
                {isIOS ? (
                  <SymbolView
                    name={focused ? "map.fill" : "map"}
                    tintColor={color}
                    size={24}
                  />
                ) : (
                  <Ionicons
                    name={focused ? "compass" : "compass-outline"}
                    size={24}
                    color={color}
                  />
                )}
              </AnimatedTabIcon>
            ),
          }}
        />
        <Tabs.Screen
          name="index"
          options={{
            title: "الرئيسية",
            tabBarIcon: ({ color, focused }) => (
              <AnimatedTabIcon focused={focused} badgeCount={unreadCount}>
                {isIOS ? (
                  <SymbolView
                    name={focused ? "house.fill" : "house"}
                    tintColor={color}
                    size={24}
                  />
                ) : (
                  <Ionicons
                    name={focused ? "home" : "home-outline"}
                    size={24}
                    color={color}
                  />
                )}
              </AnimatedTabIcon>
            ),
          }}
        />
      </Tabs>
  );
}

const styles = StyleSheet.create({
  tabIconContainer: {
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingTop: 2,
  },
  badge: {
    position: "absolute",
    top: -6,
    right: -10,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#E65100",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontFamily: "Cairo_700Bold",
    lineHeight: 14,
  },
});
