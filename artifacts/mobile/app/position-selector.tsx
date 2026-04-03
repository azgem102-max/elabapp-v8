import { useApp, SportType, Player } from "@/context/AppContext";
import { api } from "@/services/api";
import { neu, BG } from "@/constants/neu";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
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
const FIELD_W = width - 48;
const FIELD_H = FIELD_W * 0.62;

const SPORT_COLORS: Record<SportType, string> = {
  football: "#2E7D32",
  padel: "#0288D1",
  tennis: "#EF6C00",
};

const SPORT_LABELS: Record<SportType, string> = {
  football: "كرة القدم",
  padel: "بادل",
  tennis: "تنس",
};

const SPORT_ICONS: Record<SportType, "football-outline" | "tennisball-outline" | "tennisball"> = {
  football: "football-outline",
  padel: "tennisball-outline",
  tennis: "tennisball",
};

interface PositionDef {
  key: string;
  label: string;
  x: number;
  y: number;
}

const POSITIONS: Record<SportType, PositionDef[]> = {
  football: [
    { key: "حارس", label: "حارس المرمى", x: 0.5, y: 0.82 },
    { key: "مدافع", label: "مدافع", x: 0.5, y: 0.6 },
    { key: "وسط", label: "لاعب وسط", x: 0.5, y: 0.38 },
    { key: "مهاجم", label: "مهاجم", x: 0.5, y: 0.16 },
  ],
  padel: [
    { key: "يمين", label: "الجانب الأيمن", x: 0.25, y: 0.5 },
    { key: "يسار", label: "الجانب الأيسر", x: 0.75, y: 0.5 },
  ],
  tennis: [
    { key: "خط الخلفية", label: "خط الخلفية", x: 0.5, y: 0.75 },
    { key: "الشبكة", label: "لاعب الشبكة", x: 0.5, y: 0.35 },
  ],
};

function FootballFieldSVG({ color }: { color: string }) {
  const lineColor = color + "55";
  const fieldBg = color + "12";
  return (
    <View style={[fieldStyles.field, { backgroundColor: fieldBg, width: FIELD_W, height: FIELD_H }]}>
      <View style={[fieldStyles.centerLine, { backgroundColor: lineColor }]} />
      <View style={[fieldStyles.centerCircle, { backgroundColor: lineColor }]} />
      <View style={[fieldStyles.penaltyTop, { backgroundColor: lineColor }]} />
      <View style={[fieldStyles.penaltyBottom, { backgroundColor: lineColor }]} />
      <View style={[fieldStyles.goalTop, { backgroundColor: lineColor }]} />
      <View style={[fieldStyles.goalBottom, { backgroundColor: lineColor }]} />
    </View>
  );
}

function PadelCourtSVG({ color }: { color: string }) {
  const lineColor = color + "55";
  const fieldBg = color + "12";
  return (
    <View style={[fieldStyles.field, { backgroundColor: fieldBg, width: FIELD_W, height: FIELD_H }]}>
      <View style={[fieldStyles.centerLine, { backgroundColor: lineColor }]} />
      <View style={[fieldStyles.serviceLineTop, { backgroundColor: lineColor }]} />
      <View style={[fieldStyles.serviceLineBottom, { backgroundColor: lineColor }]} />
      <View style={[fieldStyles.netLine, { backgroundColor: color, height: 3 }]} />
    </View>
  );
}

function TennisCourtSVG({ color }: { color: string }) {
  const lineColor = color + "55";
  const fieldBg = color + "12";
  return (
    <View style={[fieldStyles.field, { backgroundColor: fieldBg, width: FIELD_W, height: FIELD_H }]}>
      <View style={[fieldStyles.centerLine, { backgroundColor: lineColor }]} />
      <View style={[fieldStyles.serviceLineTop, { backgroundColor: lineColor, top: "35%" }]} />
      <View style={[fieldStyles.serviceLineBottom, { backgroundColor: lineColor, bottom: "35%" }]} />
      <View style={[fieldStyles.netLine, { backgroundColor: color, height: 3 }]} />
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  field: {
    borderRadius: 16,
    overflow: "hidden",
    position: "relative",
  },
  centerLine: { position: "absolute", left: 0, right: 0, top: "50%", height: 1.5 },
  centerCircle: {
    position: "absolute", width: 60, height: 60, borderRadius: 30,
    left: "50%", top: "50%",
    marginLeft: -30, marginTop: -30,
  },
  penaltyTop: {
    position: "absolute", width: "45%", height: "28%",
    left: "27.5%", top: 0,
  },
  penaltyBottom: {
    position: "absolute", width: "45%", height: "28%",
    left: "27.5%", bottom: 0,
  },
  goalTop: {
    position: "absolute", width: "20%", height: "8%",
    left: "40%", top: 0,
  },
  goalBottom: {
    position: "absolute", width: "20%", height: "8%",
    left: "40%", bottom: 0,
  },
  serviceLineTop: { position: "absolute", left: "10%", right: "10%", top: "30%", height: 1.5 },
  serviceLineBottom: { position: "absolute", left: "10%", right: "10%", bottom: "30%", height: 1.5 },
  netLine: { position: "absolute", left: "10%", right: "10%", top: "50%", marginTop: -1 },
});

function PositionDot({
  pos, isSelected, color, onSelect,
}: {
  pos: PositionDef;
  isSelected: boolean;
  color: string;
  onSelect: () => void;
}) {
  const scale = useRef(new Animated.Value(isSelected ? 1.2 : 1)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: isSelected ? 1.2 : 1,
      tension: 180,
      friction: 10,
      useNativeDriver: true,
    }).start();
  }, [isSelected]);

  function handlePress() {
    Animated.sequence([
      Animated.spring(scale, { toValue: 1.4, tension: 300, friction: 5, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1.2, tension: 200, friction: 8, useNativeDriver: true }),
    ]).start();
    onSelect();
  }

  const left = pos.x * FIELD_W - 28;
  const top = pos.y * FIELD_H - 28;

  return (
    <Pressable
      style={[{ position: "absolute", left, top, zIndex: 10, alignItems: "center" }]}
      hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
      onPress={handlePress}
    >
      <Animated.View
        style={[
          styles.dotWrap,
          isSelected
            ? { backgroundColor: color }
            : { backgroundColor: "#fff" },
          { transform: [{ scale }] },
          isSelected && neu.raisedLg,
        ]}
      >
        {isSelected && <Ionicons name="checkmark" size={14} color="#fff" />}
      </Animated.View>
      <View
        style={[
          styles.dotLabel,
          {
            backgroundColor: isSelected ? color : "#fff",
          },
        ]}
      >
        <Text style={[styles.dotLabelText, { color: isSelected ? "#fff" : "#6C757D" }]}>
          {pos.key}
        </Text>
      </View>
    </Pressable>
  );
}

export default function PositionSelectorScreen() {
  const insets = useSafeAreaInsets();
  const { user, completeOnboarding } = useApp();
  const sports = user?.sports ?? [];
  const [step, setStep] = useState(0);
  const [positions, setPositions] = useState<Partial<Record<SportType, string>>>({});
  const [finishing, setFinishing] = useState(false);
  const [saveError, setSaveError] = useState("");
  const slideAnim = useRef(new Animated.Value(0)).current;

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  useEffect(() => {
    if (sports.length === 0) {
      router.replace("/(tabs)");
    }
  }, [sports.length]);

  if (sports.length === 0) { return null; }

  const currentSport = sports[step];
  const sc = SPORT_COLORS[currentSport];
  const sportPositions = POSITIONS[currentSport];
  const isLast = step === sports.length - 1;
  const canNext = !!positions[currentSport];

  function animateNext() {
    Animated.sequence([
      Animated.timing(slideAnim, { toValue: -20, duration: 150, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start();
  }

  async function finishOnboarding(updatedUser: Player) {
    setFinishing(true);
    setSaveError("");
    const apiSportProfiles: Record<string, { sport: string; skillLevel: string; position: string }> = {};
    updatedUser.sports.forEach((s) => {
      const sp = updatedUser.sportProfiles[s];
      apiSportProfiles[s] = {
        sport: s,
        skillLevel: sp?.skillLevel ?? "متوسط",
        position: sp?.position ?? "",
      };
    });
    let saved = true;
    try {
      await api.updateProfile({
        sports: updatedUser.sports,
        sportProfiles: apiSportProfiles,
      });
    } catch {
      saved = false;
    }
    if (!saved) {
      setSaveError("تعذّر حفظ البيانات على الخادم. ستُحفظ محلياً.");
      setFinishing(false);
      await completeOnboarding(updatedUser);
      setTimeout(() => router.replace("/(tabs)"), 1500);
      return;
    }
    await completeOnboarding(updatedUser);
    router.replace("/(tabs)");
  }

  async function handleSkip() {
    if (!isLast) {
      animateNext();
      setStep((s) => s + 1);
    } else {
      if (user) {
        const updatedProfiles = { ...user.sportProfiles };
        sports.forEach((s) => {
          if (positions[s]) {
            if (updatedProfiles[s]) {
              updatedProfiles[s] = { ...updatedProfiles[s]!, position: positions[s]! };
            } else {
              updatedProfiles[s] = { sport: s, skillLevel: "متوسط", position: positions[s]! };
            }
          }
        });
        const updatedUser: Player = { ...user, sportProfiles: updatedProfiles };
        await finishOnboarding(updatedUser);
      } else {
        router.replace("/(tabs)");
      }
    }
  }

  async function handleNext() {
    if (!canNext || finishing) return;
    if (!isLast) {
      animateNext();
      setStep((s) => s + 1);
    } else {
      if (user) {
        const updatedProfiles = { ...user.sportProfiles };
        sports.forEach((s) => {
          if (updatedProfiles[s]) {
            updatedProfiles[s] = { ...updatedProfiles[s]!, position: positions[s] ?? "" };
          } else if (positions[s]) {
            updatedProfiles[s] = { sport: s, skillLevel: "متوسط", position: positions[s]! };
          }
        });
        const updatedUser: Player = { ...user, sportProfiles: updatedProfiles };
        await finishOnboarding(updatedUser);
      } else {
        router.replace("/(tabs)");
      }
    }
  }

  function FieldDiagram() {
    if (currentSport === "football") return <FootballFieldSVG color={sc} />;
    if (currentSport === "padel") return <PadelCourtSVG color={sc} />;
    return <TennisCourtSVG color={sc} />;
  }

  return (
    <View style={[styles.container, { backgroundColor: "transparent", paddingTop: topPad + 16, paddingBottom: botPad + 24 }]}>
      <View style={styles.progressRow}>
        {sports.map((_, i) => (
          <View
            key={i}
            style={[
              styles.progressBar,
              {
                backgroundColor: i <= step ? sc : "#DEE2E6",
                flex: 1,
              },
              i <= step ? neu.inset : {},
            ]}
          />
        ))}
      </View>

      <Animated.View style={[styles.sportHeader, { transform: [{ translateY: slideAnim }] }]}>
        <View style={[styles.sportBadge, { backgroundColor: sc + "15" }]}>
          <Ionicons name={SPORT_ICONS[currentSport]} size={20} color={sc} />
          <Text style={[styles.sportStep, { color: sc }]}>
            {SPORT_LABELS[currentSport]} · {step + 1}/{sports.length}
          </Text>
        </View>
        <Text style={[styles.sportTitle, { color: "#212529" }]}>
          ما مركزك في {SPORT_LABELS[currentSport]}؟
        </Text>
        <Text style={[styles.sportSub, { color: "#6C757D" }]}>
          انقر على المركز في الملعب أو اختره من القائمة
        </Text>
      </Animated.View>

      <View style={styles.fieldContainer}>
        <FieldDiagram />
        {sportPositions.map((pos) => (
          <PositionDot
            key={pos.key}
            pos={pos}
            isSelected={positions[currentSport] === pos.key}
            color={sc}
            onSelect={() => setPositions((p) => ({ ...p, [currentSport]: pos.key }))}
          />
        ))}
      </View>

      <View style={styles.positionsList}>
        {sportPositions.map((pos) => {
          const selected = positions[currentSport] === pos.key;
          return (
            <Pressable
              key={pos.key}
              style={[
                styles.posRow,
                selected ? [neu.inset, { backgroundColor: sc + "12" }] : [neu.raisedSm, { backgroundColor: "#fff" }],
              ]}
              onPress={() => setPositions((p) => ({ ...p, [currentSport]: pos.key }))}
            >
              <View style={[styles.posIndicator, { backgroundColor: selected ? sc : "#DEE2E6" }]} />
              <Text style={[styles.posLabel, { color: selected ? sc : "#6C757D", flex: 1, textAlign: "right" }]}>
                {pos.label}
              </Text>
              {selected && <Ionicons name="checkmark-circle" size={20} color={sc} />}
            </Pressable>
          );
        })}
      </View>

      {!!saveError && (
        <View style={[styles.saveErrorBox, { backgroundColor: "#EF6C0015" }]}>
          <Ionicons name="cloud-offline-outline" size={14} color="#EF6C00" />
          <Text style={styles.saveErrorText}>{saveError}</Text>
        </View>
      )}

      <Pressable
        style={[styles.nextBtn, (canNext && !finishing) ? { backgroundColor: sc } : [neu.inset, { backgroundColor: BG }]]}
        onPress={handleNext}
        disabled={!canNext || finishing}
      >
        {finishing ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <>
            {!isLast && <Ionicons name="chevron-back" size={20} color={canNext ? "#fff" : "#ADB5BD"} />}
            <Text style={[styles.nextBtnText, { color: canNext ? "#fff" : "#ADB5BD" }]}>
              {isLast ? "تأكيد المركز والبدء" : `التالي: ${SPORT_LABELS[sports[step + 1]]}`}
            </Text>
          </>
        )}
      </Pressable>

      <Pressable style={styles.skipBtn} onPress={handleSkip} disabled={finishing}>
        <Text style={[styles.skipText, finishing && { opacity: 0.5 }]}>تخطي</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, gap: 16 },
  progressRow: { flexDirection: "row", gap: 8 },
  progressBar: { height: 6, borderRadius: 3 },
  sportHeader: { gap: 6, alignItems: "flex-end" },
  sportBadge: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 50, alignSelf: "flex-end",
  },
  sportStep: { fontSize: 13, fontFamily: "Cairo_600SemiBold" },
  sportTitle: { fontSize: 22, fontFamily: "Cairo_700Bold", textAlign: "right" },
  sportSub: { fontSize: 13, fontFamily: "Cairo_400Regular", textAlign: "right" },
  fieldContainer: {
    position: "relative", width: FIELD_W, height: FIELD_H,
    alignSelf: "center",
  },
  dotWrap: {
    width: 32, height: 32, borderRadius: 16,
    alignItems: "center", justifyContent: "center",
  },
  dotLabel: {
    marginTop: 4, paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: 8,
  },
  dotLabelText: { fontSize: 10, fontFamily: "Cairo_600SemiBold" },
  positionsList: { gap: 8 },
  posRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14,
  },
  posIndicator: { width: 10, height: 10, borderRadius: 5 },
  posLabel: { fontSize: 14, fontFamily: "Cairo_600SemiBold" },
  nextBtn: {
    paddingVertical: 16, borderRadius: 50,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    marginTop: 4,
  },
  nextBtnText: { fontSize: 17, fontFamily: "Cairo_700Bold" },
  skipBtn: {
    alignItems: "center", justifyContent: "center",
    paddingVertical: 10,
  },
  skipText: { fontSize: 14, fontFamily: "Cairo_600SemiBold", color: "#ADB5BD" },
  saveErrorBox: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12,
  },
  saveErrorText: { flex: 1, fontSize: 12, fontFamily: "Cairo_600SemiBold", color: "#EF6C00", textAlign: "right" },
});
