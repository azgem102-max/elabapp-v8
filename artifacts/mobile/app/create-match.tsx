import { useApp, SportType } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { neu } from "@/constants/neu";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState, useRef, useEffect } from "react";
import { SportGradientButton } from "@/components/SportGradientButton";
import { GlassScreenHeader } from "@/components/glass/GlassScreenHeader";
import {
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
import themeColors from "@/constants/colors";

const _sc = themeColors.light;
const SPORT_OPTIONS: { key: SportType; label: string; color: string; lightBg: string }[] = [
  { key: "football", label: "كرة القدم", color: _sc.football, lightBg: _sc.footballContainer },
  { key: "padel", label: "بادل", color: _sc.padel, lightBg: _sc.padelContainer },
  { key: "tennis", label: "تنس", color: _sc.tennis, lightBg: _sc.tennisContainer },
];

const SPORT_COLOR_MAP: Record<SportType, string> = {
  football: _sc.football,
  padel: _sc.padel,
  tennis: _sc.tennis,
};

const SPORT_EMOJI: Record<SportType, string> = {
  football: "⚽",
  padel: "🏓",
  tennis: "🎾",
};

const VENUES = ["ملعب الأمير محمد", "أكاديمية بادل الرياض", "نادي التنس الملكي", "ملعب الهلال الصغير", "مركز الشباب الرياضي"];
const TIMES = ["07:00", "08:00", "09:00", "10:00", "16:00", "17:00", "18:00", "19:00", "20:00", "21:00"];

function getNext14Days() {
  return Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return d;
  });
}

const DAY_LABELS = ["أحد", "إثن", "ثلا", "أرب", "خمي", "جمع", "سبت"];
const MONTH_LABELS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

const STEP_LABELS = ["النوع", "الرياضة", "التفاصيل", "الإعدادات"];

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) }
    : { r: 0, g: 0, b: 0 };
}

function toHex(n: number): string {
  return n.toString(16).padStart(2, "0");
}

function interpolateColor(from: string, to: string, progress: number): string {
  const f = hexToRgb(from);
  const t = hexToRgb(to);
  const r = Math.round(f.r + (t.r - f.r) * progress);
  const g = Math.round(f.g + (t.g - f.g) * progress);
  const b = Math.round(f.b + (t.b - f.b) * progress);
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function withAlpha(color: string, alpha: number): string {
  const { r, g, b } = hexToRgb(color);
  return `rgba(${r},${g},${b},${alpha})`;
}

interface SoftInputProps {
  value: string;
  onChangeText: (v: string) => void;
  onBlurValidate?: () => void;
  onChangeValidate?: (v: string) => void;
  placeholder: string;
  accentColor: string;
  multiline?: boolean;
  keyboardType?: "default" | "numeric";
  error?: string;
  label: string;
  colors: ReturnType<typeof useColors>;
}

function SoftInput({ value, onChangeText, onBlurValidate, onChangeValidate, placeholder, accentColor, multiline, keyboardType, error, label, colors }: SoftInputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={[softStyles.label, { color: colors.onSurface }]}>{label}</Text>
      <View
        style={[
          softStyles.inputWrap,
          { backgroundColor: colors.surfaceContainerHigh },
          focused && !error && { borderBottomColor: accentColor, borderBottomWidth: 2 },
          !!error && { borderBottomColor: colors.destructive, borderBottomWidth: 2 },
          !focused && !error && { borderBottomWidth: 1, borderBottomColor: withAlpha(colors.mutedForeground ?? "#888", 0.2) },
        ]}
      >
        <TextInput
          style={[softStyles.input, { color: colors.onSurface, fontFamily: "Cairo_600SemiBold" }]}
          value={value}
          onChangeText={(v) => {
            onChangeText(v);
            onChangeValidate?.(v);
          }}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedForeground}
          textAlign="right"
          multiline={multiline}
          keyboardType={keyboardType ?? "default"}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            onBlurValidate?.();
          }}
        />
      </View>
      {error ? <Text style={[softStyles.errorText, { color: colors.destructive }]}>{error}</Text> : null}
    </View>
  );
}

const softStyles = StyleSheet.create({
  label: { fontSize: 14, fontFamily: "Cairo_700Bold", textAlign: "right" },
  inputWrap: {
    borderRadius: 14,
    borderBottomWidth: 1,
    borderBottomColor: "transparent",
    overflow: "hidden",
  },
  input: { paddingHorizontal: 16, paddingVertical: 14, fontSize: 15 },
  errorText: { fontSize: 12, fontFamily: "Cairo_400Regular", textAlign: "right" },
});

export default function CreateMatchScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { createMatch, user, groups } = useApp();
  const params = useLocalSearchParams<{ groupId?: string; venue?: string }>();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const initialGroupId = params.groupId ?? undefined;
  const initialVenue = params.venue ?? "";

  const [currentStep, setCurrentStep] = useState(0);
  const slideAnim = useRef(new Animated.Value(0)).current;

  const [isPublic, setIsPublic] = useState(!initialGroupId);
  const [sessionType, setSessionType] = useState<"match" | "training">("match");
  const [sport, setSport] = useState<SportType>("football");
  const [prevSport, setPrevSport] = useState<SportType>("football");
  const sportTransition = useRef(new Animated.Value(1)).current;
  const [animatedAccent, setAnimatedAccent] = useState(SPORT_COLOR_MAP.football);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedDate, setSelectedDate] = useState(0);
  const [selectedTime, setSelectedTime] = useState("20:00");
  const [venue, setVenue] = useState(initialVenue);
  const [venueUrl, setVenueUrl] = useState("");
  const [showVenueSuggestions, setShowVenueSuggestions] = useState(false);
  const [matchFormat, setMatchFormat] = useState<"single" | "double">("double");
  const [maxPlayers, setMaxPlayers] = useState(10);
  const [totalCost, setTotalCost] = useState("500");
  const [skillLevel, setSkillLevel] = useState<"beginner" | "intermediate" | "advanced" | "professional" | null>(null);
  const [selectedGroupId, setSelectedGroupId] = useState<string | undefined>(initialGroupId);
  const [venueUrlError, setVenueUrlError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const days = getNext14Days();
  const sportOpt = SPORT_OPTIONS.find((s) => s.key === sport)!;
  const myGroups = groups.filter((g) => g.isJoined);
  const selectedGroup = myGroups.find((g) => g.id === selectedGroupId);

  const accentColor = animatedAccent;
  const accentBg = sportOpt.lightBg;

  useEffect(() => {
    const fromColor = SPORT_COLOR_MAP[prevSport];
    const toColor = SPORT_COLOR_MAP[sport];
    sportTransition.setValue(0);
    const listener = sportTransition.addListener(({ value }) => {
      setAnimatedAccent(interpolateColor(fromColor, toColor, value));
    });
    Animated.timing(sportTransition, {
      toValue: 1,
      duration: 400,
      useNativeDriver: false,
    }).start(() => {
      sportTransition.removeListener(listener);
      setAnimatedAccent(toColor);
    });
    return () => {
      sportTransition.removeListener(listener);
    };
  }, [sport, prevSport]);

  const isPadelOrTennis = sport === "padel" || sport === "tennis";

  function handleSportChange(newSport: SportType) {
    if (newSport === sport) return;
    setPrevSport(sport);
    setSport(newSport);
    if (newSport === "padel" || newSport === "tennis") {
      setMaxPlayers(matchFormat === "single" ? 2 : 4);
    } else {
      setMaxPlayers(newSport === "football" ? 10 : 4);
    }
    Haptics.selectionAsync();
  }

  function handleFormatChange(format: "single" | "double") {
    setMatchFormat(format);
    setMaxPlayers(format === "single" ? 2 : 4);
    Haptics.selectionAsync();
  }

  function goToStep(next: number) {
    Haptics.selectionAsync();
    Animated.sequence([
      Animated.timing(slideAnim, { toValue: -20, duration: 120, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
    ]).start();
    setCurrentStep(next);
    setErrors({});
  }

  function isValidUrl(url: string): boolean {
    if (!url.trim()) return true;
    try { new URL(url.trim()); return true; } catch { return false; }
  }

  function validateStep(): boolean {
    const e: Record<string, string> = {};
    if (currentStep === 2) {
      if (!title.trim()) e.title = "أدخل عنوان المباراة";
      if (!venue.trim()) e.venue = "أدخل اسم الملعب";
      if (!isValidUrl(venueUrl)) {
        setVenueUrlError("رابط غير صحيح، تأكد من أنه يبدأ بـ https://");
        return false;
      }
      setVenueUrlError("");
    }
    if (currentStep === 3) {
      if (isNaN(Number(totalCost)) || Number(totalCost) < 0) e.cost = "أدخل مبلغ صحيح";
      if (!isPublic && !selectedGroupId) e.group = "يجب اختيار مجموعة للمباراة الخاصة";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function validateAll(): boolean {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = "أدخل عنوان المباراة";
    if (!venue.trim()) e.venue = "أدخل اسم الملعب";
    if (isNaN(Number(totalCost)) || Number(totalCost) < 0) e.cost = "أدخل مبلغ صحيح";
    if (!isPublic && !selectedGroupId) e.group = "يجب اختيار مجموعة للمباراة الخاصة";
    if (!isValidUrl(venueUrl)) {
      setVenueUrlError("رابط غير صحيح، تأكد من أنه يبدأ بـ https://");
      setErrors(e);
      return false;
    }
    setVenueUrlError("");
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleNext() {
    if (!validateStep()) return;
    if (currentStep < 3) {
      goToStep(currentStep + 1);
    }
  }

  function handleBack() {
    if (currentStep > 0) {
      goToStep(currentStep - 1);
    } else {
      router.back();
    }
  }

  async function handleCreate() {
    if (!validateAll() || submitting) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSubmitting(true);
    setSubmitError("");
    const effectiveMaxPlayers = isPadelOrTennis ? (matchFormat === "single" ? 2 : 4) : (sport === "football" ? maxPlayers : 4);
    const totalCostNum = Number(totalCost) || 0;
    const costPerPlayer = effectiveMaxPlayers > 0 ? Math.round((totalCostNum / effectiveMaxPlayers) * 100) / 100 : 0;
    try {
      const newId = await createMatch({
        title: title.trim(),
        sport,
        date: days[selectedDate],
        time: selectedTime,
        venue,
        location: venueUrl.trim() || undefined,
        maxPlayers: effectiveMaxPlayers,
        cost: costPerPlayer,
        isPublic,
        organizerId: user?.id ?? "currentUser",
        organizerName: user?.nickname ?? "مجهول",
        organizerReliability: user?.reliability ?? null,
        status: "upcoming",
        sessionType,
        matchFormat: isPadelOrTennis ? matchFormat : undefined,
        skillLevel: skillLevel ?? undefined,
        description: description.trim() || undefined,
        invitedGroupId: isPublic ? undefined : selectedGroupId,
      });
      if (newId) {
        router.replace({ pathname: "/match-details", params: { id: newId } });
      } else {
        router.replace("/(tabs)");
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "فشل إنشاء المباراة، يرجى المحاولة مجدداً");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView style={[styles.container, { backgroundColor: "transparent" }]} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <GlassScreenHeader style={{ paddingTop: topPad + 8, paddingBottom: 8 }}>
        <View style={styles.navHeader}>
          <Pressable onPress={handleBack} style={[styles.backBtn, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}>
            <Ionicons name="chevron-forward" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={[styles.navTitle, { color: colors.onSurface }]}>إنشاء مباراة</Text>
          <View style={{ width: 40 }} />
        </View>
      </GlassScreenHeader>

      <View style={[styles.stepperContainer, { paddingHorizontal: 20, marginBottom: 4 }]}>
        {STEP_LABELS.map((label, i) => (
          <View key={i} style={styles.stepItem}>
            {i < STEP_LABELS.length - 1 && (
              <View style={[styles.stepLine, { backgroundColor: i < currentStep ? accentColor : colors.mutedForeground + "40" }]} />
            )}
            <View style={[
              styles.stepDot,
              i === currentStep && { backgroundColor: accentColor },
              i < currentStep && { backgroundColor: accentColor },
              i > currentStep && { backgroundColor: colors.mutedForeground + "25" },
            ]}>
              {i < currentStep ? (
                <Ionicons name="checkmark" size={12} color="#fff" />
              ) : (
                <Text style={[styles.stepDotText, { color: i === currentStep ? "#fff" : colors.mutedForeground }]}>{i + 1}</Text>
              )}
            </View>
            <Text style={[styles.stepLabel, { color: i === currentStep ? accentColor : i < currentStep ? accentColor : colors.mutedForeground }]}>
              {label}
            </Text>
          </View>
        ))}
      </View>

      <Animated.View style={{ flex: 1, transform: [{ translateY: slideAnim }] }}>
        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: botPad + 24 }]} showsVerticalScrollIndicator={false}>

          {currentStep === 0 && (
            <View style={styles.stepContent}>
              <Text style={[styles.stepTitle, { color: colors.onSurface }]}>نوع الجلسة</Text>
              <Text style={[styles.stepSubtitle, { color: colors.mutedForeground }]}>اختر نوع الجلسة وهل هي مفتوحة للجميع أم خاصة</Text>

              <View style={{ gap: 10, marginTop: 8 }}>
                <Text style={[styles.sectionLabel, { color: colors.onSurface }]}>نوع الجلسة</Text>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <Pressable
                    style={[
                      styles.typeCard,
                      neu.raised,
                      { flex: 1 },
                      sessionType === "match"
                        ? { backgroundColor: sportOpt.lightBg }
                        : { backgroundColor: colors.surfaceContainerLow },
                    ]}
                    onPress={() => { setSessionType("match"); Haptics.selectionAsync(); }}
                  >
                    <View style={[styles.typeCardIcon, { backgroundColor: sessionType === "match" ? accentColor : colors.surfaceContainerHigh }]}>
                      <Ionicons name="football-outline" size={24} color={sessionType === "match" ? "#fff" : colors.onSurfaceVariant} />
                    </View>
                    <View style={styles.typeCardInfo}>
                      <Text style={[styles.typeCardTitle, { color: sessionType === "match" ? accentColor : colors.onSurface }]}>مباراة</Text>
                      <Text style={[styles.typeCardDesc, { color: colors.mutedForeground }]}>منافسة بين الفرق</Text>
                    </View>
                    {sessionType === "match" && <Ionicons name="checkmark-circle" size={20} color={accentColor} />}
                  </Pressable>

                  <Pressable
                    style={[
                      styles.typeCard,
                      neu.raised,
                      { flex: 1 },
                      sessionType === "training"
                        ? { backgroundColor: sportOpt.lightBg }
                        : { backgroundColor: colors.surfaceContainerLow },
                    ]}
                    onPress={() => { setSessionType("training"); Haptics.selectionAsync(); }}
                  >
                    <View style={[styles.typeCardIcon, { backgroundColor: sessionType === "training" ? accentColor : colors.surfaceContainerHigh }]}>
                      <Ionicons name="barbell-outline" size={24} color={sessionType === "training" ? "#fff" : colors.onSurfaceVariant} />
                    </View>
                    <View style={styles.typeCardInfo}>
                      <Text style={[styles.typeCardTitle, { color: sessionType === "training" ? accentColor : colors.onSurface }]}>تمرين</Text>
                      <Text style={[styles.typeCardDesc, { color: colors.mutedForeground }]}>جلسة تدريبية</Text>
                    </View>
                    {sessionType === "training" && <Ionicons name="checkmark-circle" size={20} color={accentColor} />}
                  </Pressable>
                </View>
              </View>

              <View style={{ gap: 14, marginTop: 16 }}>
                <Text style={[styles.sectionLabel, { color: colors.onSurface }]}>مستوى الخصوصية</Text>
                <Pressable
                  style={[
                    styles.typeCard,
                    neu.raised,
                    isPublic
                      ? { backgroundColor: sportOpt.lightBg }
                      : { backgroundColor: colors.surfaceContainerLow },
                  ]}
                  onPress={() => { setIsPublic(true); setSelectedGroupId(undefined); Haptics.selectionAsync(); }}
                >
                  <View style={[styles.typeCardIcon, { backgroundColor: isPublic ? accentColor : colors.surfaceContainerHigh }]}>
                    <Ionicons name="globe-outline" size={28} color={isPublic ? "#fff" : colors.onSurfaceVariant} />
                  </View>
                  <View style={styles.typeCardInfo}>
                    <Text style={[styles.typeCardTitle, { color: isPublic ? accentColor : colors.onSurface }]}>عامة</Text>
                    <Text style={[styles.typeCardDesc, { color: colors.mutedForeground }]}>مفتوحة لأي لاعب، تظهر في الاستكشاف</Text>
                  </View>
                  {isPublic && <Ionicons name="checkmark-circle" size={24} color={accentColor} />}
                </Pressable>

                <Pressable
                  style={[
                    styles.typeCard,
                    neu.raised,
                    !isPublic
                      ? { backgroundColor: sportOpt.lightBg }
                      : { backgroundColor: colors.surfaceContainerLow },
                  ]}
                  onPress={() => { setIsPublic(false); Haptics.selectionAsync(); }}
                >
                  <View style={[styles.typeCardIcon, { backgroundColor: !isPublic ? accentColor : colors.surfaceContainerHigh }]}>
                    <Ionicons name="lock-closed-outline" size={28} color={!isPublic ? "#fff" : colors.onSurfaceVariant} />
                  </View>
                  <View style={styles.typeCardInfo}>
                    <Text style={[styles.typeCardTitle, { color: !isPublic ? accentColor : colors.onSurface }]}>خاصة</Text>
                    <Text style={[styles.typeCardDesc, { color: colors.mutedForeground }]}>مرتبطة بمجموعة محددة، بدعوة فقط</Text>
                  </View>
                  {!isPublic && <Ionicons name="checkmark-circle" size={24} color={accentColor} />}
                </Pressable>
              </View>
            </View>
          )}

          {currentStep === 1 && (
            <View style={styles.stepContent}>
              <Text style={[styles.stepTitle, { color: colors.onSurface }]}>اختر الرياضة</Text>
              <Text style={[styles.stepSubtitle, { color: colors.mutedForeground }]}>الألوان ستتغير تدريجياً حسب رياضتك المختارة</Text>

              <View style={{ gap: 14, marginTop: 8 }}>
                {SPORT_OPTIONS.map((s) => (
                  <Pressable
                    key={s.key}
                    style={[
                      styles.sportCard,
                      neu.raised,
                      sport === s.key
                        ? { backgroundColor: s.lightBg }
                        : { backgroundColor: colors.surfaceContainerLow },
                    ]}
                    onPress={() => handleSportChange(s.key)}
                  >
                    <LinearGradient
                      colors={sport === s.key ? [s.color, s.color + "CC"] : [colors.surfaceContainerHigh, colors.surfaceContainerHigh]}
                      style={styles.sportCardBadge}
                    >
                      <Text style={styles.sportCardBadgeEmoji}>{SPORT_EMOJI[s.key]}</Text>
                    </LinearGradient>
                    <View style={styles.sportCardInfo}>
                      <Text style={[styles.sportCardTitle, { color: sport === s.key ? s.color : colors.onSurface }]}>{s.label}</Text>
                      <Text style={[styles.sportCardDesc, { color: colors.mutedForeground }]}>
                        {s.key === "football" ? "حتى 22 لاعب" : "فردي (2) أو مزدوج (4)"}
                      </Text>
                    </View>
                    {sport === s.key && <Ionicons name="checkmark-circle" size={24} color={s.color} />}
                  </Pressable>
                ))}
              </View>

              {isPadelOrTennis && (
                <View style={{ gap: 10, marginTop: 16 }}>
                  <Text style={[styles.sectionLabel, { color: colors.onSurface }]}>نوع اللعب</Text>
                  <View style={{ gap: 10 }}>
                    <Pressable
                      style={[
                        styles.typeCard,
                        neu.raised,
                        matchFormat === "single"
                          ? { backgroundColor: sportOpt.lightBg }
                          : { backgroundColor: colors.surfaceContainerLow },
                      ]}
                      onPress={() => handleFormatChange("single")}
                    >
                      <View style={[styles.typeCardIcon, { backgroundColor: matchFormat === "single" ? accentColor : colors.surfaceContainerHigh }]}>
                        <Ionicons name="person-outline" size={24} color={matchFormat === "single" ? "#fff" : colors.onSurfaceVariant} />
                      </View>
                      <View style={styles.typeCardInfo}>
                        <Text style={[styles.typeCardTitle, { color: matchFormat === "single" ? accentColor : colors.onSurface }]}>فردي (1 ضد 1)</Text>
                        <Text style={[styles.typeCardDesc, { color: colors.mutedForeground }]}>لاعبان فقط — مباراة فردية</Text>
                      </View>
                      {matchFormat === "single" && <Ionicons name="checkmark-circle" size={24} color={accentColor} />}
                    </Pressable>

                    <Pressable
                      style={[
                        styles.typeCard,
                        neu.raised,
                        matchFormat === "double"
                          ? { backgroundColor: sportOpt.lightBg }
                          : { backgroundColor: colors.surfaceContainerLow },
                      ]}
                      onPress={() => handleFormatChange("double")}
                    >
                      <View style={[styles.typeCardIcon, { backgroundColor: matchFormat === "double" ? accentColor : colors.surfaceContainerHigh }]}>
                        <Ionicons name="people-outline" size={24} color={matchFormat === "double" ? "#fff" : colors.onSurfaceVariant} />
                      </View>
                      <View style={styles.typeCardInfo}>
                        <Text style={[styles.typeCardTitle, { color: matchFormat === "double" ? accentColor : colors.onSurface }]}>مزدوج (2 ضد 2)</Text>
                        <Text style={[styles.typeCardDesc, { color: colors.mutedForeground }]}>أربعة لاعبين — مباراة مزدوجة</Text>
                      </View>
                      {matchFormat === "double" && <Ionicons name="checkmark-circle" size={24} color={accentColor} />}
                    </Pressable>
                  </View>
                </View>
              )}
            </View>
          )}

          {currentStep === 2 && (
            <View style={styles.stepContent}>
              <Text style={[styles.stepTitle, { color: colors.onSurface }]}>تفاصيل المباراة</Text>
              <Text style={[styles.stepSubtitle, { color: colors.mutedForeground }]}>أخبرنا أكثر عن موعدك الرياضي</Text>

              <View style={{ gap: 20, marginTop: 8 }}>
                <SoftInput
                  label="عنوان المباراة"
                  value={title}
                  onChangeText={setTitle}
                  onChangeValidate={(v) => {
                    if (v.trim()) setErrors((e) => ({ ...e, title: "" }));
                  }}
                  onBlurValidate={() => {
                    if (!title.trim()) {
                      setErrors((e) => ({ ...e, title: "أدخل عنوان المباراة" }));
                    }
                  }}
                  placeholder="مثال: مباراة الجمعة المعتادة"
                  accentColor={accentColor}
                  error={errors.title}
                  colors={colors}
                />

                <SoftInput
                  label="وصف (اختياري)"
                  value={description}
                  onChangeText={setDescription}
                  placeholder="أضف تفاصيل إضافية عن المباراة..."
                  accentColor={accentColor}
                  multiline
                  colors={colors}
                />

                <View style={[styles.surfaceCard, neu.raised, { backgroundColor: colors.surfaceContainerLow }]}>
                  <View style={[styles.surfaceCardHeader, { borderBottomColor: withAlpha(accentColor, 0.12) }]}>
                    <Ionicons name="calendar-outline" size={18} color={accentColor} />
                    <Text style={[styles.surfaceCardTitle, { color: colors.onSurface }]}>التاريخ</Text>
                  </View>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 4, paddingHorizontal: 4 }}>
                    {days.map((d, i) => {
                      const isSelected = selectedDate === i;
                      return (
                        <Pressable
                          key={i}
                          style={[
                            styles.dateCard,
                            isSelected
                              ? [{ backgroundColor: accentColor }]
                              : [neu.raisedSm, { backgroundColor: colors.surfaceContainerHigh }],
                          ]}
                          onPress={() => setSelectedDate(i)}
                        >
                          <Text style={[styles.dateDayName, { color: isSelected ? "#fff" : colors.mutedForeground }]}>
                            {DAY_LABELS[d.getDay()]}
                          </Text>
                          <Text style={[styles.dateNum, { color: isSelected ? "#fff" : colors.onSurface }]}>{d.getDate()}</Text>
                          <Text style={[styles.dateMonth, { color: isSelected ? "rgba(255,255,255,0.8)" : colors.mutedForeground }]}>
                            {MONTH_LABELS[d.getMonth()].slice(0, 3)}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>

                <View style={[styles.surfaceCard, neu.raised, { backgroundColor: colors.surfaceContainerLow }]}>
                  <View style={[styles.surfaceCardHeader, { borderBottomColor: withAlpha(accentColor, 0.12) }]}>
                    <Ionicons name="time-outline" size={18} color={accentColor} />
                    <Text style={[styles.surfaceCardTitle, { color: colors.onSurface }]}>الوقت</Text>
                  </View>
                  <View style={styles.timesGrid}>
                    {TIMES.map((t) => (
                      <Pressable
                        key={t}
                        style={[
                          styles.timeChip,
                          selectedTime === t
                            ? { backgroundColor: accentColor }
                            : [neu.raisedSm, { backgroundColor: colors.surfaceContainerHigh }],
                        ]}
                        onPress={() => setSelectedTime(t)}
                      >
                        <Text style={[styles.timeText, { color: selectedTime === t ? "#fff" : colors.onSurfaceVariant }]}>{t}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                <View style={{ gap: 6 }}>
                  <Text style={[softStyles.label, { color: colors.onSurface }]}>الملعب</Text>
                  <View style={[
                    softStyles.inputWrap,
                    { backgroundColor: colors.surfaceContainerHigh, borderBottomColor: errors.venue ? colors.destructive : accentColor, borderBottomWidth: errors.venue ? 2 : 1 },
                  ]}>
                    <TextInput
                      style={[softStyles.input, { color: colors.onSurface, fontFamily: "Cairo_600SemiBold" }]}
                      value={venue}
                      onChangeText={(v) => {
                        setVenue(v);
                        setShowVenueSuggestions(v.length > 0);
                        if (v.trim()) setErrors((e) => ({ ...e, venue: "" }));
                      }}
                      onBlur={() => {
                        if (!venue.trim()) setErrors((e) => ({ ...e, venue: "أدخل اسم الملعب" }));
                      }}
                      placeholder="ابحث عن ملعب أو أدخل اسمه..."
                      placeholderTextColor={colors.mutedForeground}
                      textAlign="right"
                    />
                  </View>
                  {showVenueSuggestions && (
                    <View style={[styles.suggestions, neu.raised, { backgroundColor: colors.surfaceContainerLow, borderRadius: 16 }]}>
                      {VENUES.filter((v) => v.includes(venue)).map((v) => (
                        <Pressable key={v} style={styles.suggestion} onPress={() => { setVenue(v); setShowVenueSuggestions(false); }}>
                          <Ionicons name="location-outline" size={16} color={accentColor} />
                          <Text style={[styles.suggestionText, { color: colors.onSurface, fontFamily: "Cairo_400Regular" }]}>{v}</Text>
                        </Pressable>
                      ))}
                    </View>
                  )}
                  {errors.venue && <Text style={[softStyles.errorText, { color: colors.destructive }]}>{errors.venue}</Text>}
                </View>

                <View style={{ gap: 6 }}>
                  <Text style={[softStyles.label, { color: colors.onSurface }]}>رابط موقع الملعب (اختياري)</Text>
                  <View style={[
                    softStyles.inputWrap,
                    { backgroundColor: colors.surfaceContainerHigh, borderBottomColor: venueUrlError ? colors.destructive : accentColor, borderBottomWidth: venueUrlError ? 2 : 1 },
                  ]}>
                    <TextInput
                      style={[softStyles.input, { color: colors.onSurface, fontFamily: "Cairo_600SemiBold" }]}
                      value={venueUrl}
                      onChangeText={(v) => {
                        setVenueUrl(v);
                        if (!v.trim() || isValidUrl(v)) setVenueUrlError("");
                      }}
                      onBlur={() => {
                        if (venueUrl.trim() && !isValidUrl(venueUrl)) {
                          setVenueUrlError("رابط غير صحيح، تأكد من أنه يبدأ بـ https://");
                        }
                      }}
                      placeholder="https://maps.google.com/..."
                      placeholderTextColor={colors.mutedForeground}
                      textAlign="right"
                      keyboardType="url"
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>
                  {venueUrlError ? <Text style={[softStyles.errorText, { color: colors.destructive }]}>{venueUrlError}</Text> : null}
                </View>
              </View>
            </View>
          )}

          {currentStep === 3 && (
            <View style={styles.stepContent}>
              <Text style={[styles.stepTitle, { color: colors.onSurface }]}>الإعدادات والنشر</Text>
              <Text style={[styles.stepSubtitle, { color: colors.mutedForeground }]}>اضبط خيارات المباراة ثم راجع الملخص</Text>

              <View style={{ gap: 20, marginTop: 8 }}>
                <View style={{ gap: 8 }}>
                  <Text style={[styles.sectionLabel, { color: colors.onSurface }]}>عدد اللاعبين</Text>
                  {sport === "football" ? (
                    <View style={[styles.counterRow, neu.inset, { backgroundColor: colors.surfaceContainerHigh, borderRadius: 18, padding: 8 }]}>
                      <Pressable style={[styles.counterBtn, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]} onPress={() => setMaxPlayers((p) => Math.max(2, p - 2))}>
                        <Ionicons name="remove" size={20} color={colors.onSurface} />
                      </Pressable>
                      <Text style={[styles.counterVal, { color: accentColor }]}>{maxPlayers}</Text>
                      <Pressable style={[styles.counterBtn, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]} onPress={() => setMaxPlayers((p) => Math.min(22, p + 2))}>
                        <Ionicons name="add" size={20} color={colors.onSurface} />
                      </Pressable>
                    </View>
                  ) : isPadelOrTennis ? (
                    <View style={[styles.fixedPlayersBadge, neu.inset, { backgroundColor: colors.surfaceContainerHigh, borderRadius: 18 }]}>
                      <View style={[styles.fixedPlayersNum, { backgroundColor: withAlpha(accentColor, 0.1) }]}>
                        <Text style={[styles.fixedPlayersNumText, { color: accentColor }]}>{matchFormat === "single" ? 2 : 4}</Text>
                      </View>
                      <View style={styles.fixedPlayersInfo}>
                        <Text style={[styles.fixedPlayersTitle, { color: colors.onSurface }]}>
                          {matchFormat === "single" ? "فردي — لاعبان" : "مزدوج — 4 لاعبين"}
                        </Text>
                        <Text style={[styles.fixedPlayersDesc, { color: colors.mutedForeground }]}>
                          {matchFormat === "single" ? `${sportOpt.label} فردي (1 ضد 1)` : `${sportOpt.label} مزدوج (2 ضد 2)`}
                        </Text>
                      </View>
                      <Ionicons name="information-circle-outline" size={18} color={accentColor} />
                    </View>
                  ) : (
                    <View style={[styles.fixedPlayersBadge, neu.inset, { backgroundColor: colors.surfaceContainerHigh, borderRadius: 18 }]}>
                      <View style={[styles.fixedPlayersNum, { backgroundColor: withAlpha(accentColor, 0.1) }]}>
                        <Text style={[styles.fixedPlayersNumText, { color: accentColor }]}>4</Text>
                      </View>
                      <View style={styles.fixedPlayersInfo}>
                        <Text style={[styles.fixedPlayersTitle, { color: colors.onSurface }]}>4 لاعبين (ثابت)</Text>
                        <Text style={[styles.fixedPlayersDesc, { color: colors.mutedForeground }]}>{sportOpt.label} يُلعب بفريقين من لاعبين</Text>
                      </View>
                      <Ionicons name="information-circle-outline" size={18} color={accentColor} />
                    </View>
                  )}
                </View>

                <View style={{ gap: 8 }}>
                  <Text style={[styles.sectionLabel, { color: colors.onSurface }]}>مستوى اللاعب</Text>
                  <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                    {([
                      { key: null, label: "كل المستويات", icon: "🎯" },
                      { key: "beginner" as const, label: "مبتدئ", icon: "🌱" },
                      { key: "intermediate" as const, label: "متوسط", icon: "⚡" },
                      { key: "advanced" as const, label: "متقدم", icon: "🏆" },
                      { key: "professional" as const, label: "احترافي", icon: "⭐" },
                    ] as { key: "beginner" | "intermediate" | "advanced" | "professional" | null; label: string; icon: string }[]).map((lvl) => {
                      const isSelected = skillLevel === lvl.key;
                      return (
                        <Pressable
                          key={String(lvl.key)}
                          style={[
                            styles.skillChip,
                            isSelected
                              ? [neu.inset, { backgroundColor: withAlpha(accentColor, 0.15), borderColor: accentColor, borderWidth: 1.5 }]
                              : [neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }],
                          ]}
                          onPress={() => { setSkillLevel(lvl.key); Haptics.selectionAsync(); }}
                        >
                          <Text style={styles.skillChipEmoji}>{lvl.icon}</Text>
                          <Text style={[styles.skillChipText, { color: isSelected ? accentColor : colors.onSurface }]}>{lvl.label}</Text>
                          {isSelected && <Ionicons name="checkmark-circle" size={14} color={accentColor} />}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <SoftInput
                  label="التكلفة الإجمالية للمباراة (ر.س)"
                  value={totalCost}
                  onChangeText={setTotalCost}
                  onChangeValidate={(v) => {
                    if (!isNaN(Number(v)) && Number(v) >= 0) {
                      setErrors((e) => ({ ...e, cost: "" }));
                    } else {
                      setErrors((e) => ({ ...e, cost: "أدخل مبلغ صحيح" }));
                    }
                  }}
                  onBlurValidate={() => {
                    if (isNaN(Number(totalCost)) || Number(totalCost) < 0) {
                      setErrors((e) => ({ ...e, cost: "أدخل مبلغ صحيح" }));
                    }
                  }}
                  placeholder="0"
                  accentColor={accentColor}
                  keyboardType="numeric"
                  error={errors.cost}
                  colors={colors}
                />

                {!isPublic && (
                  <View style={{ gap: 8 }}>
                    <Text style={[styles.sectionLabel, { color: colors.onSurface }]}>اختر المجموعة</Text>
                    {myGroups.length === 0 ? (
                      <View style={[styles.note, { backgroundColor: colors.surfaceContainerLow }]}>
                        <Ionicons name="alert-circle-outline" size={16} color={colors.mutedForeground} />
                        <Text style={[styles.noteText, { color: colors.mutedForeground }]}>انضم لمجموعة أولاً لإنشاء مباراة خاصة بها</Text>
                      </View>
                    ) : (
                      <View style={styles.groupsRow}>
                        {myGroups.map((g) => (
                          <Pressable
                            key={g.id}
                            style={[
                              styles.groupChip,
                              selectedGroupId === g.id
                                ? [neu.inset, { backgroundColor: accentBg }]
                                : [neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }],
                            ]}
                            onPress={() => setSelectedGroupId(g.id)}
                          >
                            <Text style={[styles.groupChipText, { color: selectedGroupId === g.id ? accentColor : colors.onSurfaceVariant }]}>{g.name}</Text>
                          </Pressable>
                        ))}
                      </View>
                    )}
                    {errors.group && <Text style={[softStyles.errorText, { color: colors.destructive }]}>{errors.group}</Text>}
                  </View>
                )}

                <View style={[styles.summaryCard, neu.raised, { backgroundColor: colors.surfaceContainerLow, overflow: "hidden" }]}>
                  <View style={[styles.summaryAccentStripe, { backgroundColor: accentColor }]} />
                  <Text style={[styles.summaryTitle, { color: accentColor }]}>ملخص المباراة</Text>
                  <View style={styles.summaryRows}>
                    <View style={styles.summaryRow}>
                      <Text style={[styles.summaryVal, { color: colors.onSurface }]}>{isPublic ? "عامة" : "خاصة"}</Text>
                      <Text style={[styles.summaryKey, { color: colors.mutedForeground }]}>النوع</Text>
                    </View>
                    <View style={styles.summaryRow}>
                      <Text style={[styles.summaryVal, { color: colors.onSurface }]}>{sportOpt.label}</Text>
                      <Text style={[styles.summaryKey, { color: colors.mutedForeground }]}>الرياضة</Text>
                    </View>
                    <View style={styles.summaryRow}>
                      <Text style={[styles.summaryVal, { color: colors.onSurface }]}>{title || "—"}</Text>
                      <Text style={[styles.summaryKey, { color: colors.mutedForeground }]}>العنوان</Text>
                    </View>
                    <View style={styles.summaryRow}>
                      <Text style={[styles.summaryVal, { color: colors.onSurface }]}>
                        {days[selectedDate]
                          ? `${DAY_LABELS[days[selectedDate].getDay()]} ${days[selectedDate].getDate()} ${MONTH_LABELS[days[selectedDate].getMonth()]}`
                          : "—"}
                      </Text>
                      <Text style={[styles.summaryKey, { color: colors.mutedForeground }]}>التاريخ</Text>
                    </View>
                    <View style={styles.summaryRow}>
                      <Text style={[styles.summaryVal, { color: colors.onSurface }]}>{selectedTime}</Text>
                      <Text style={[styles.summaryKey, { color: colors.mutedForeground }]}>الوقت</Text>
                    </View>
                    <View style={styles.summaryRow}>
                      <Text style={[styles.summaryVal, { color: colors.onSurface }]}>{venue || "—"}</Text>
                      <Text style={[styles.summaryKey, { color: colors.mutedForeground }]}>الملعب</Text>
                    </View>
                    {isPadelOrTennis && (
                      <View style={styles.summaryRow}>
                        <Text style={[styles.summaryVal, { color: colors.onSurface }]}>{matchFormat === "single" ? "فردي" : "مزدوج"}</Text>
                        <Text style={[styles.summaryKey, { color: colors.mutedForeground }]}>نوع اللعب</Text>
                      </View>
                    )}
                    <View style={styles.summaryRow}>
                      <Text style={[styles.summaryVal, { color: colors.onSurface }]}>
                        {isPadelOrTennis ? (matchFormat === "single" ? 2 : 4) : (sport === "football" ? maxPlayers : 4)} لاعب
                      </Text>
                      <Text style={[styles.summaryKey, { color: colors.mutedForeground }]}>عدد اللاعبين</Text>
                    </View>
                    <View style={styles.summaryRow}>
                      <Text style={[styles.summaryVal, { color: accentColor }]}>
                        {Number(totalCost) || 0} ر.س
                      </Text>
                      <Text style={[styles.summaryKey, { color: colors.mutedForeground }]}>إجمالي القطة</Text>
                    </View>
                    <View style={styles.summaryRow}>
                      <Text style={[styles.summaryVal, { color: accentColor }]}>
                        {(() => {
                          const p = isPadelOrTennis ? (matchFormat === "single" ? 2 : 4) : (sport === "football" ? maxPlayers : 4);
                          const share = p > 0 ? Math.round((Number(totalCost) || 0) / p * 100) / 100 : 0;
                          return `${share} ر.س`;
                        })()}
                      </Text>
                      <Text style={[styles.summaryKey, { color: colors.mutedForeground }]}>حصة كل لاعب</Text>
                    </View>
                    <View style={styles.summaryRow}>
                      <Text style={[styles.summaryVal, { color: colors.onSurface }]}>
                        {skillLevel === "beginner" ? "مبتدئ 🌱" : skillLevel === "intermediate" ? "متوسط ⚡" : skillLevel === "advanced" ? "متقدم 🏆" : skillLevel === "professional" ? "احترافي ⭐" : "كل المستويات 🎯"}
                      </Text>
                      <Text style={[styles.summaryKey, { color: colors.mutedForeground }]}>مستوى اللاعب</Text>
                    </View>
                    {selectedGroup && (
                      <View style={styles.summaryRow}>
                        <Text style={[styles.summaryVal, { color: colors.onSurface }]}>{selectedGroup.name}</Text>
                        <Text style={[styles.summaryKey, { color: colors.mutedForeground }]}>المجموعة</Text>
                      </View>
                    )}
                  </View>
                </View>

                {submitError ? (
                  <View style={[styles.submitErrorBox, { backgroundColor: colors.destructive + "18", borderRadius: 14 }]}>
                    <Ionicons name="alert-circle-outline" size={18} color={colors.destructive} />
                    <Text style={[styles.submitErrorText, { color: colors.destructive }]}>{submitError}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          )}

          <View style={styles.actionsRow}>
            {currentStep < 3 ? (
              <SportGradientButton
                label="التالي"
                gradientStart={accentColor}
                gradientEnd={withAlpha(accentColor, 0.8)}
                onPress={handleNext}
              />
            ) : (
              <SportGradientButton
                label="نشر المباراة"
                gradientStart={accentColor}
                gradientEnd={withAlpha(accentColor, 0.8)}
                onPress={handleCreate}
                loading={submitting}
                disabled={submitting}
              />
            )}
          </View>
        </ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  navHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 12 },
  navTitle: { fontSize: 18, fontFamily: "Cairo_700Bold", lineHeight: 28 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },

  stepperContainer: { flexDirection: "row", alignItems: "flex-start", justifyContent: "center", marginBottom: 12 },
  stepItem: { flexDirection: "column", alignItems: "center", gap: 4, position: "relative", flex: 1 },
  stepDot: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  stepDotText: { fontSize: 11, fontFamily: "Cairo_700Bold" },
  stepLabel: { fontSize: 11, fontFamily: "Cairo_600SemiBold" },
  stepLine: { position: "absolute", top: 13, left: "50%", right: "-50%", height: 2, zIndex: -1 },

  scroll: { paddingHorizontal: 20, gap: 0 },
  stepContent: { gap: 0, paddingBottom: 16 },
  stepTitle: { fontSize: 22, fontFamily: "Cairo_700Bold", textAlign: "right", lineHeight: 36, marginBottom: 4 },
  stepSubtitle: { fontSize: 14, fontFamily: "Cairo_400Regular", textAlign: "right", lineHeight: 22, marginBottom: 8 },
  sectionLabel: { fontSize: 14, fontFamily: "Cairo_700Bold", textAlign: "right" },

  typeCard: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderRadius: 20 },
  typeCardIcon: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  typeCardInfo: { flex: 1, gap: 2, alignItems: "flex-end" },
  typeCardTitle: { fontSize: 17, fontFamily: "Cairo_700Bold" },
  typeCardDesc: { fontSize: 12, fontFamily: "Cairo_400Regular", textAlign: "right", lineHeight: 20 },

  sportCard: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderRadius: 20 },
  sportCardBadge: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  sportCardBadgeEmoji: { fontSize: 24 },
  sportCardInfo: { flex: 1, gap: 2, alignItems: "flex-end" },
  sportCardTitle: { fontSize: 17, fontFamily: "Cairo_700Bold" },
  sportCardDesc: { fontSize: 12, fontFamily: "Cairo_400Regular", textAlign: "right" },

  surfaceCard: { borderRadius: 20, padding: 16, gap: 12 },
  surfaceCardHeader: { flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 10, justifyContent: "flex-end" },
  surfaceCardTitle: { fontSize: 14, fontFamily: "Cairo_700Bold" },

  dateCard: { width: 60, paddingVertical: 14, borderRadius: 16, alignItems: "center", gap: 4 },
  dateDayName: { fontSize: 11, fontFamily: "Cairo_600SemiBold" },
  dateNum: { fontSize: 20, fontFamily: "Cairo_700Bold" },
  dateMonth: { fontSize: 10, fontFamily: "Cairo_400Regular" },

  timesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, justifyContent: "flex-end" },
  timeChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24 },
  timeText: { fontSize: 14, fontFamily: "Cairo_600SemiBold" },

  suggestions: { marginTop: 4, overflow: "hidden" },
  suggestion: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 12, justifyContent: "flex-end" },
  suggestionText: { fontSize: 14 },

  counterRow: { flexDirection: "row", alignItems: "center", gap: 16, justifyContent: "center" },
  counterBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  counterVal: { fontSize: 22, fontFamily: "Cairo_700Bold", minWidth: 40, textAlign: "center" },

  fixedPlayersBadge: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  fixedPlayersNum: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  fixedPlayersNumText: { fontSize: 22, fontFamily: "Cairo_700Bold" },
  fixedPlayersInfo: { flex: 1, alignItems: "flex-end", gap: 2 },
  fixedPlayersTitle: { fontSize: 15, fontFamily: "Cairo_700Bold" },
  fixedPlayersDesc: { fontSize: 12, fontFamily: "Cairo_400Regular", textAlign: "right", lineHeight: 20 },

  skillChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  skillChipEmoji: { fontSize: 15 },
  skillChipText: { fontSize: 13, fontFamily: "Cairo_700Bold" },

  groupsRow: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  groupChip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  groupChipText: { fontSize: 13, fontFamily: "Cairo_700Bold" },

  note: { flexDirection: "row", gap: 6, alignItems: "center", padding: 10, borderRadius: 10 },
  noteText: { fontSize: 12, fontFamily: "Cairo_600SemiBold", flex: 1, textAlign: "right", lineHeight: 20 },

  summaryCard: { borderRadius: 20, padding: 18, gap: 12 },
  summaryAccentStripe: { position: "absolute", left: 0, top: 0, bottom: 0, width: 4 },
  summaryTitle: { fontSize: 16, fontFamily: "Cairo_700Bold", textAlign: "right" },
  summaryRows: { gap: 10 },
  summaryRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  summaryKey: { fontSize: 13, fontFamily: "Cairo_600SemiBold" },
  summaryVal: { fontSize: 13, fontFamily: "Cairo_400Regular", flex: 1, textAlign: "right" },

  actionsRow: { marginTop: 8 },

  submitErrorBox: { flexDirection: "row", alignItems: "center", gap: 8, padding: 14, justifyContent: "flex-end" },
  submitErrorText: { fontSize: 13, fontFamily: "Cairo_600SemiBold", textAlign: "right", flex: 1, lineHeight: 20 },
});
