import { useApp, SportType, SkillLevel, Player } from "@/context/AppContext";
import { api, getSavedUserId } from "@/services/api";
import { neu, BG } from "@/constants/neu";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SPORTS: { key: SportType; label: string; color: string; icon: "football-outline" | "tennisball-outline" | "tennisball" }[] = [
  { key: "football", label: "كرة القدم", color: "#2E7D32", icon: "football-outline" },
  { key: "padel", label: "بادل", color: "#0288D1", icon: "tennisball-outline" },
  { key: "tennis", label: "تنس", color: "#EF6C00", icon: "tennisball" },
];

const LEVELS: SkillLevel[] = ["مبتدئ", "متوسط", "محترف"];

const STEPS = ["المعلومات الأساسية", "اختيار الرياضات"];

function StepperIndicator({ currentStep, totalSteps }: { currentStep: number; totalSteps: number }) {
  return (
    <View style={stepperStyles.container}>
      {Array.from({ length: totalSteps }).map((_, i) => {
        const isCompleted = i < currentStep;
        const isActive = i === currentStep;
        const lineColor = isCompleted ? "#2E7D32" : "#DEE2E6";
        return (
          <React.Fragment key={i}>
            <View style={stepperStyles.stepWrap}>
              <View
                style={[
                  stepperStyles.stepCircle,
                  isCompleted
                    ? { backgroundColor: "#2E7D32" }
                    : isActive
                    ? { backgroundColor: "#C8E6C9" }
                    : { backgroundColor: "#DEE2E6" },
                ]}
              >
                {isCompleted ? (
                  <Ionicons name="checkmark" size={14} color="#fff" />
                ) : (
                  <Text style={[stepperStyles.stepNum, { color: isActive ? "#2E7D32" : "#ADB5BD" }]}>
                    {i + 1}
                  </Text>
                )}
              </View>
              <Text
                style={[
                  stepperStyles.stepLabel,
                  { color: isActive ? "#212529" : isCompleted ? "#2E7D32" : "#ADB5BD" },
                ]}
              >
                {STEPS[i]}
              </Text>
            </View>
            {i < totalSteps - 1 && (
              <View style={[stepperStyles.line, { backgroundColor: lineColor }]} />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
}

const stepperStyles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    gap: 0,
  },
  stepWrap: { alignItems: "center", gap: 6 },
  stepCircle: {
    width: 32, height: 32, borderRadius: 16,
    alignItems: "center", justifyContent: "center",
  },
  stepNum: { fontSize: 13, fontFamily: "Cairo_700Bold" },
  stepLabel: { fontSize: 11, fontFamily: "Cairo_600SemiBold", textAlign: "center", maxWidth: 80 },
  line: { flex: 1, height: 2, marginHorizontal: 8, marginBottom: 20, borderRadius: 1 },
});

export default function ProfileSetupScreen() {
  const insets = useSafeAreaInsets();
  const { setUser, refreshProfile } = useApp();
  const [step, setStep] = useState(0);
  const [nickname, setNickname] = useState("");
  const [nicknameFocused, setNicknameFocused] = useState(false);
  const [selectedSports, setSelectedSports] = useState<SportType[]>([]);
  const [skillLevels, setSkillLevels] = useState<Partial<Record<SportType, SkillLevel>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const slideAnim = useRef(new Animated.Value(0)).current;

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const step0Valid = nickname.trim().length >= 2;
  const step1Valid = selectedSports.length > 0 && selectedSports.every((s) => skillLevels[s]);
  const canContinue = step === 0 ? step0Valid : step1Valid && !saving;

  function toggleSport(sport: SportType) {
    setSelectedSports((prev) =>
      prev.includes(sport) ? prev.filter((s) => s !== sport) : [...prev, sport]
    );
  }

  function goToStep(nextStep: number) {
    Animated.sequence([
      Animated.timing(slideAnim, { toValue: -30, duration: 150, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start();
    setStep(nextStep);
  }

  async function handleContinue() {
    if (step === 0) {
      goToStep(1);
      return;
    }
    setSaving(true);
    const sportProfiles: Partial<Record<SportType, { sport: SportType; skillLevel: SkillLevel; position: string }>> = {};
    selectedSports.forEach((s) => {
      sportProfiles[s] = { sport: s, skillLevel: skillLevels[s]!, position: "" };
    });
    const savedUserId = await getSavedUserId();

    const primarySkillLevel = selectedSports.length > 0 ? skillLevels[selectedSports[0]] : undefined;
    setSaveError("");
    try {
      await api.updateProfile({
        name: nickname.trim(),
        sports: selectedSports,
        skillLevel: primarySkillLevel,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "تعذّر حفظ البيانات. سيتم المتابعة محلياً.";
      setSaveError(msg);
    }

    const userObj: Player = {
      id: savedUserId ?? "currentUser",
      nickname: nickname.trim(),
      sports: selectedSports,
      sportProfiles,
      matchesPlayed: 0,
      reliability: null,
      badges: [],
      rating: { artist: 0, rock: 0, bolt: 0 },
    };
    setUser(userObj);
    setSaving(false);
    refreshProfile().catch(() => {});
    router.push("/position-selector");
  }

  return (
    <KeyboardAvoidingView style={[styles.container, { backgroundColor: "transparent" }]} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View style={[styles.topBar, { paddingTop: topPad + 16, paddingHorizontal: 24 }]}>
        <Pressable
          onPress={() => step > 0 ? goToStep(step - 1) : router.back()}
          style={[styles.backBtn, neu.raisedSm, { backgroundColor: BG }]}
        >
          <Ionicons name="chevron-forward" size={20} color="#212529" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <StepperIndicator currentStep={step} totalSteps={2} />
        </View>
        <View style={{ width: 42 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: botPad + 40 }]} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.stepContent, { transform: [{ translateX: slideAnim }] }]}>
          {step === 0 ? (
            <>
              <View style={styles.header}>
                <View style={[styles.avatarCircle, neu.raised, { backgroundColor: BG }]}>
                  <View style={[styles.avatarInner, neu.inset, { backgroundColor: BG }]}>
                    <Ionicons name="person" size={40} color="#2E7D32" />
                  </View>
                </View>
                <Text style={[styles.title, { color: "#212529" }]}>أنشئ ملفك الرياضي</Text>
                <Text style={[styles.subtitle, { color: "#6C757D" }]}>
                  ليعرف زملاؤك من أنت في الملعب
                </Text>
              </View>

              <View style={styles.section}>
                <Text style={[styles.label, { color: "#212529" }]}>الاسم المستعار</Text>
                <Text style={[styles.sublabel, { color: "#6C757D" }]}>الاسم الذي سيراه اللاعبون الآخرون</Text>
                <View style={[styles.inputWrap, nicknameFocused ? neu.inset : neu.raised, { backgroundColor: BG, borderRadius: 18, borderBottomColor: nicknameFocused ? "#2E7D32" : "rgba(138,135,120,0.25)", borderBottomWidth: nicknameFocused ? 2 : 1 }]}>
                  <TextInput
                    style={[styles.input, { color: "#212529", fontFamily: "Cairo_600SemiBold" }]}
                    value={nickname}
                    onChangeText={(t) => { setNickname(t); setSaveError(""); }}
                    onFocus={() => setNicknameFocused(true)}
                    onBlur={() => setNicknameFocused(false)}
                    placeholder="مثال: الصخرة، الغزال، الحارس..."
                    placeholderTextColor="#ADB5BD"
                    textAlign="right"
                    maxLength={20}
                  />
                </View>
                <View style={styles.nicknameHintRow}>
                  <Text style={[styles.nicknameHint, { color: nickname.trim().length > 0 && nickname.trim().length < 2 ? "#EF6C00" : "#ADB5BD" }]}>
                    {nickname.trim().length > 0 && nickname.trim().length < 2
                      ? "الاسم قصير جداً (٢ أحرف على الأقل)"
                      : `${nickname.trim().length}/20`}
                  </Text>
                </View>
              </View>
            </>
          ) : (
            <>
              <View style={styles.header}>
                <Text style={[styles.title, { color: "#212529" }]}>اختر رياضاتك</Text>
                <Text style={[styles.subtitle, { color: "#6C757D" }]}>
                  يمكنك اختيار أكثر من رياضة وتحديد مستواك
                </Text>
              </View>

              <View style={styles.section}>
                <View style={styles.sportsRow}>
                  {SPORTS.map((sport) => {
                    const selected = selectedSports.includes(sport.key);
                    return (
                      <Pressable
                        key={sport.key}
                        style={[
                          styles.sportChip,
                          selected ? [neu.inset, { backgroundColor: sport.color + "18" }] : [neu.raisedSm, { backgroundColor: BG }],
                        ]}
                        onPress={() => toggleSport(sport.key)}
                      >
                        <View style={[styles.sportIconBubble, { backgroundColor: selected ? sport.color + "20" : "#F8F9FA" }]}>
                          <Ionicons name={sport.icon} size={22} color={selected ? sport.color : "#ADB5BD"} />
                        </View>
                        <Text style={[styles.sportChipText, { color: selected ? sport.color : "#6C757D" }]}>
                          {sport.label}
                        </Text>
                        {selected && <Ionicons name="checkmark-circle" size={18} color={sport.color} />}
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {selectedSports.map((sportKey) => {
                const sport = SPORTS.find((s) => s.key === sportKey)!;
                return (
                  <View key={sportKey} style={[styles.section, styles.levelSection, { backgroundColor: sport.color + "08", borderRadius: 16, paddingLeft: 14, paddingRight: 14 }]}>
                    <Text style={[styles.label, { color: sport.color }]}>
                      مستواك في {sport.label}
                    </Text>
                    <View style={styles.levelsRow}>
                      {LEVELS.map((level) => {
                        const active = skillLevels[sportKey] === level;
                        return (
                          <Pressable
                            key={level}
                            style={[
                              styles.levelChip,
                              active ? [neu.inset, { backgroundColor: sport.color + "20" }] : [neu.raisedSm, { backgroundColor: BG }],
                            ]}
                            onPress={() => setSkillLevels((prev) => ({ ...prev, [sportKey]: level }))}
                          >
                            <Text style={[styles.levelText, { color: active ? sport.color : "#6C757D" }]}>{level}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                );
              })}
            </>
          )}
        </Animated.View>

        {!!saveError && (
          <View style={styles.saveErrorBox}>
            <Ionicons name="cloud-offline-outline" size={16} color="#EF6C00" />
            <Text style={styles.saveErrorText}>{saveError}</Text>
          </View>
        )}

        <Pressable
          style={[styles.btnWrapper, canContinue ? {} : [neu.inset, { backgroundColor: BG }]]}
          onPress={handleContinue}
          disabled={!canContinue}
        >
          {canContinue ? (
            <LinearGradient
              colors={["#2E7D32", "#C8E6C9"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.btn}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons name="chevron-back" size={20} color="#fff" />
                  <Text style={[styles.btnText, { color: "#fff" }]}>
                    {step === 0 ? "التالي: اختيار الرياضات" : "اختيار المراكز"}
                  </Text>
                </>
              )}
            </LinearGradient>
          ) : (
            <View style={styles.btn}>
              <Ionicons name="chevron-back" size={20} color="#ADB5BD" />
              <Text style={[styles.btnText, { color: "#ADB5BD" }]}>
                {step === 0 ? "التالي: اختيار الرياضات" : "اختيار المراكز"}
              </Text>
            </View>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 12 },
  backBtn: {
    width: 42, height: 42, borderRadius: 21,
    alignItems: "center", justifyContent: "center",
  },
  scroll: { paddingHorizontal: 24, gap: 24 },
  stepContent: { gap: 24 },
  header: { alignItems: "center", gap: 10 },
  avatarCircle: { width: 90, height: 90, borderRadius: 45, alignItems: "center", justifyContent: "center" },
  avatarInner: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 24, fontFamily: "Cairo_700Bold", textAlign: "center" },
  subtitle: { fontSize: 14, fontFamily: "Cairo_400Regular", textAlign: "center" },
  section: { gap: 10 },
  levelSection: { borderRadius: 4, paddingVertical: 4 },
  label: { fontSize: 16, fontFamily: "Cairo_700Bold", textAlign: "right" },
  sublabel: { fontSize: 13, fontFamily: "Cairo_400Regular", textAlign: "right", marginTop: -4 },
  inputWrap: { overflow: "hidden" },
  input: { paddingHorizontal: 16, paddingVertical: 14, fontSize: 16 },
  sportsRow: { gap: 12 },
  sportChip: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 16, paddingVertical: 14, borderRadius: 18,
  },
  sportIconBubble: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  sportChipText: { flex: 1, fontSize: 15, fontFamily: "Cairo_700Bold", textAlign: "right" },
  levelsRow: { flexDirection: "row", gap: 10 },
  levelChip: { flex: 1, paddingVertical: 13, borderRadius: 50, alignItems: "center" },
  levelText: { fontSize: 14, fontFamily: "Cairo_600SemiBold" },
  nicknameHintRow: { alignItems: "flex-end", marginTop: -4 },
  nicknameHint: { fontSize: 12, fontFamily: "Cairo_400Regular" },
  saveErrorBox: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "#EF6C0015", paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 12,
  },
  saveErrorText: { flex: 1, fontSize: 12, fontFamily: "Cairo_600SemiBold", color: "#EF6C00", textAlign: "right" },
  btnWrapper: { borderRadius: 50, overflow: "hidden", marginTop: 8 },
  btn: { paddingVertical: 16, borderRadius: 50, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  btnText: { fontSize: 17, fontFamily: "Cairo_700Bold" },
});
