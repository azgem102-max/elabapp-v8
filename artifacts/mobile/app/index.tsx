import { useApp } from "@/context/AppContext";
import { neu } from "@/constants/neu";
import themeColors from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");
const c = themeColors.light;

const SPORTS = [
  { label: "كرة القدم", icon: "football-outline" as const, color: c.football, bg: c.footballContainer, delay: 0 },
  { label: "بادل", icon: "tennisball-outline" as const, color: c.padel, bg: c.padelContainer, delay: 120 },
  { label: "تنس", icon: "tennisball" as const, color: c.tennis, bg: c.tennisContainer, delay: 240 },
];

function SportCard({ sport, index }: { sport: typeof SPORTS[0]; index: number }) {
  const translateY = useRef(new Animated.Value(50)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 0,
        duration: 420,
        delay: 350 + sport.delay,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 380,
        delay: 350 + sport.delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const rotation = index === 0 ? "-8deg" : index === 2 ? "8deg" : "0deg";
  const marginTop = index === 1 ? -12 : 8;

  return (
    <Animated.View
      style={[
        styles.sportCard,
        neu.raised,
        {
          backgroundColor: sport.bg,
          transform: [{ rotate: rotation }, { translateY }],
          marginTop,
          opacity,
          width: (width - 104) / 3,
        },
      ]}
    >
      <View style={[styles.sportIconWrap, { borderRadius: 16, backgroundColor: sport.color + "18" }]}>
        <Ionicons name={sport.icon} size={28} color={sport.color} />
      </View>
      <Text style={[styles.sportLabel, { color: "#212529" }]}>{sport.label}</Text>
    </Animated.View>
  );
}

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const { isOnboarded } = useApp();

  const logoScale = useRef(new Animated.Value(0.6)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslateY = useRef(new Animated.Value(-30)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const featuresOpacity = useRef(new Animated.Value(0)).current;
  const btnTranslateY = useRef(new Animated.Value(40)).current;
  const btnOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isOnboarded) {
      router.replace("/(tabs)");
      return;
    }

    Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, { toValue: 1, tension: 70, friction: 8, useNativeDriver: true }),
        Animated.timing(logoOpacity, { toValue: 1, duration: 350, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(titleTranslateY, { toValue: 0, duration: 350, useNativeDriver: true }),
        Animated.timing(titleOpacity, { toValue: 1, duration: 350, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(featuresOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.spring(btnTranslateY, { toValue: 0, tension: 60, friction: 10, useNativeDriver: true }),
        Animated.timing(btnOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]),
    ]).start();
  }, [isOnboarded]);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: "transparent", paddingTop: topPad, paddingBottom: botPad + 24 }]}>
      <Animated.View style={[styles.topSection, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}>
        <View style={[styles.logoWrap, neu.raisedLg, { backgroundColor: "#fff" }]}>
          <View style={[styles.logoInner, { backgroundColor: c.footballContainer }]}>
            <Text style={[styles.logoText, { color: c.football }]}>ع</Text>
          </View>
        </View>
      </Animated.View>

      <Animated.View style={[styles.titleSection, { opacity: titleOpacity, transform: [{ translateY: titleTranslateY }] }]}>
        <Text style={[styles.appName, { color: c.foreground }]}>العب</Text>
        <Text style={[styles.tagline, { color: c.mutedForeground }]}>
          مجتمع الرياضة الموثوق في المملكة
        </Text>
      </Animated.View>

      <View style={styles.cardsRow}>
        {SPORTS.map((sport, i) => (
          <SportCard key={i} sport={sport} index={i} />
        ))}
      </View>

      <Animated.View style={[styles.features, { opacity: featuresOpacity }]}>
        {[
          { icon: "shield-checkmark-outline" as const, text: "مؤشر الموثوقية™", color: c.football },
          { icon: "wallet-outline" as const, text: "دفتر القطة", color: c.padel },
          { icon: "people-outline" as const, text: "مجتمع اللاعبين", color: c.tennis },
        ].map((f, i) => (
          <View key={i} style={[styles.featureRow, neu.raisedSm, { backgroundColor: c.surfaceContainerLowest }]}>
            <Text style={[styles.featureText, { color: c.foreground }]}>{f.text}</Text>
            <View style={[styles.featureIcon, { borderRadius: 14, backgroundColor: f.color + "15" }]}>
              <Ionicons name={f.icon} size={18} color={f.color} />
            </View>
          </View>
        ))}
      </Animated.View>

      <Animated.View style={[styles.startButtonWrap, { opacity: btnOpacity, transform: [{ translateY: btnTranslateY }] }]}>
        <Pressable
          style={styles.startButton}
          onPress={() => router.push("/phone")}
        >
          <LinearGradient
            colors={[c.football, c.primaryLight]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.startButtonGradient}
          >
            <Text style={styles.startButtonText}>ابدأ الآن</Text>
            <View style={styles.startArrow}>
              <Ionicons name="chevron-back-outline" size={20} color={c.football} />
            </View>
          </LinearGradient>
        </Pressable>
        <Text style={[styles.disclaimer, { color: c.muted }]}>
          بالمتابعة، أنت توافق على شروط الاستخدام وسياسة الخصوصية
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "space-between", paddingHorizontal: 24 },
  topSection: { alignItems: "center", marginTop: 16 },
  titleSection: { alignItems: "center", gap: 6 },
  logoWrap: {
    width: 90, height: 90, borderRadius: 45,
    alignItems: "center", justifyContent: "center",
  },
  logoInner: {
    width: 72, height: 72, borderRadius: 36,
    alignItems: "center", justifyContent: "center",
  },
  logoText: { fontSize: 38, fontFamily: "Cairo_900Black" },
  appName: { fontSize: 46, fontFamily: "Cairo_900Black", letterSpacing: -1, lineHeight: 58 },
  tagline: { fontSize: 15, fontFamily: "Cairo_400Regular", textAlign: "center", lineHeight: 24 },
  cardsRow: { flexDirection: "row", gap: 14, alignItems: "center", justifyContent: "center" },
  sportCard: {
    paddingVertical: 22,
    borderRadius: 24,
    alignItems: "center",
    gap: 10,
  },
  sportIconWrap: {
    width: 52, height: 52,
    alignItems: "center", justifyContent: "center",
  },
  sportLabel: { fontSize: 11, fontFamily: "Cairo_700Bold", textAlign: "center" },
  features: { width: "100%", gap: 10 },
  featureRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 18, paddingVertical: 14,
    borderRadius: 18,
  },
  featureIcon: {
    width: 38, height: 38,
    alignItems: "center", justifyContent: "center",
  },
  featureText: { fontSize: 15, fontFamily: "Cairo_600SemiBold", lineHeight: 24 },
  startButtonWrap: { width: "100%", gap: 12, alignItems: "center" },
  startButton: {
    width: "100%", borderRadius: 24, overflow: "hidden",
  },
  startButtonGradient: {
    width: "100%", paddingVertical: 16,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  startButtonText: { fontSize: 18, fontFamily: "Cairo_700Bold", color: "#fff" },
  startArrow: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "#fff",
    alignItems: "center", justifyContent: "center",
  },
  disclaimer: { fontSize: 11, fontFamily: "Cairo_400Regular", textAlign: "center", lineHeight: 18 },
});
