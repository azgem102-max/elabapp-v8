import { useApp, sportColor, Match } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { neu } from "@/constants/neu";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState, useRef } from "react";
import {
  Alert,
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
import { GlassScreenHeader } from "@/components/glass/GlassScreenHeader";
import { SportGradientButton } from "@/components/SportGradientButton";

const VENUES = ["ملعب الأمير محمد", "أكاديمية بادل الرياض", "نادي التنس الملكي", "ملعب الهلال الصغير", "مركز الشباب الرياضي"];
const TIMES = ["07:00", "08:00", "09:00", "10:00", "16:00", "17:00", "18:00", "19:00", "20:00", "21:00"];

const DAY_LABELS = ["أحد", "إثن", "ثلا", "أرب", "خمي", "جمع", "سبت"];
const MONTH_LABELS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

function getNext14Days() {
  return Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return d;
  });
}

function withAlpha(color: string, alpha: number): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(color);
  if (!result) return color;
  const r = parseInt(result[1]!, 16);
  const g = parseInt(result[2]!, 16);
  const b = parseInt(result[3]!, 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

interface SoftInputProps {
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  accentColor: string;
  multiline?: boolean;
  keyboardType?: "default" | "numeric" | "url";
  error?: string;
  label: string;
  colors: ReturnType<typeof useColors>;
  onBlur?: () => void;
}

function SoftInput({ value, onChangeText, placeholder, accentColor, multiline, keyboardType, error, label, colors, onBlur }: SoftInputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={[styles.label, { color: colors.onSurface }]}>{label}</Text>
      <View
        style={[
          styles.inputWrap,
          { backgroundColor: colors.surfaceContainerHigh },
          focused && !error && { borderBottomColor: accentColor, borderBottomWidth: 2 },
          !!error && { borderBottomColor: colors.destructive, borderBottomWidth: 2 },
          !focused && !error && { borderBottomWidth: 1, borderBottomColor: withAlpha(colors.mutedForeground ?? "#888", 0.2) },
        ]}
      >
        <TextInput
          style={[styles.input, { color: colors.onSurface, fontFamily: "Cairo_600SemiBold" }]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedForeground}
          textAlign="right"
          multiline={multiline}
          keyboardType={keyboardType ?? "default"}
          onFocus={() => setFocused(true)}
          onBlur={() => { setFocused(false); onBlur?.(); }}
        />
      </View>
      {error ? <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text> : null}
    </View>
  );
}

export default function EditMatchScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { matches, updateMatch, user } = useApp();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const match = matches.find((m) => m.id === id) as Match | undefined;

  const days = getNext14Days();

  const [title, setTitle] = useState(match?.title ?? "");
  const [venue, setVenue] = useState(match?.venue ?? "");
  const [venueUrl, setVenueUrl] = useState(match?.location ?? "");
  const [cost, setCost] = useState(String(match?.cost ?? 0));
  const [description, setDescription] = useState(match?.description ?? "");
  const [selectedTime, setSelectedTime] = useState(match?.time ?? "20:00");
  const [showVenueSuggestions, setShowVenueSuggestions] = useState(false);

  const [maxPlayers, setMaxPlayers] = useState(match?.maxPlayers ?? 10);
  const [skillLevel, setSkillLevel] = useState<"beginner" | "intermediate" | "advanced" | "professional" | null>(
    (match?.skillLevel as "beginner" | "intermediate" | "advanced" | "professional" | null | undefined) ?? null
  );

  const getInitialDateIndex = () => {
    if (!match) return null;
    const matchDate = new Date(match.date + "T00:00:00");
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const daysDiff = Math.round((matchDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (daysDiff >= 0 && daysDiff < 14) return daysDiff;
    return null;
  };
  const [selectedDate, setSelectedDate] = useState<number | null>(getInitialDateIndex);

  const [venueUrlError, setVenueUrlError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const sc = match ? sportColor(match.sport, colors) : colors.primary;

  if (!match) {
    return (
      <View style={[styles.container, { alignItems: "center", justifyContent: "center", backgroundColor: "transparent" }]}>
        <Text style={{ color: colors.onSurface, fontFamily: "Cairo_700Bold", fontSize: 16 }}>المباراة غير موجودة</Text>
        <Pressable onPress={() => router.back()} style={{ marginTop: 16 }}>
          <Text style={{ color: sc, fontFamily: "Cairo_700Bold", fontSize: 14 }}>العودة</Text>
        </Pressable>
      </View>
    );
  }

  if (match.organizerId !== user?.id) {
    return (
      <View style={[styles.container, { alignItems: "center", justifyContent: "center", backgroundColor: "transparent" }]}>
        <Text style={{ color: colors.onSurface, fontFamily: "Cairo_700Bold", fontSize: 16 }}>غير مخوّل بتعديل هذه المباراة</Text>
      </View>
    );
  }

  function isValidUrl(url: string): boolean {
    if (!url.trim()) return true;
    try { new URL(url.trim()); return true; } catch { return false; }
  }

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = "أدخل عنوان المباراة";
    if (!venue.trim()) e.venue = "أدخل اسم الملعب";
    if (isNaN(Number(cost)) || Number(cost) < 0) e.cost = "أدخل مبلغ صحيح";
    if (!isValidUrl(venueUrl)) {
      setVenueUrlError("رابط غير صحيح، تأكد من أنه يبدأ بـ https://");
      setErrors(e);
      return false;
    }
    setVenueUrlError("");
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSave() {
    if (!validate() || saving) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSaving(true);

    let dateStr: string | undefined;
    if (selectedDate !== null) {
      const dateObj = days[selectedDate];
      dateStr = dateObj
        ? `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, "0")}-${String(dateObj.getDate()).padStart(2, "0")}`
        : match.date;
    } else {
      dateStr = match.date;
    }

    const ok = await updateMatch(match.id, {
      title: title.trim(),
      venue: venue.trim(),
      location: venueUrl.trim() || null,
      date: dateStr,
      time: selectedTime,
      cost: Number(cost),
      maxPlayers: match.sport === "football" ? maxPlayers : match.maxPlayers,
      description: description.trim() || undefined,
      skillLevel: skillLevel,
    });

    setSaving(false);
    if (ok) {
      router.back();
    } else {
      Alert.alert("خطأ", "تعذّر تحديث المباراة، يرجى المحاولة مجدداً");
    }
  }

  const isPadelOrTennis = match.sport === "padel" || match.sport === "tennis";

  return (
    <KeyboardAvoidingView style={[styles.container, { backgroundColor: "transparent" }]} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <GlassScreenHeader style={{ paddingTop: topPad + 8, paddingBottom: 8 }}>
        <View style={styles.navHeader}>
          <Pressable onPress={() => router.back()} style={[styles.backBtn, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}>
            <Ionicons name="chevron-forward" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={[styles.navTitle, { color: colors.onSurface }]}>تعديل المباراة</Text>
          <View style={{ width: 40 }} />
        </View>
      </GlassScreenHeader>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: botPad + 24, paddingTop: 16 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>المعلومات الأساسية</Text>

          <SoftInput
            label="عنوان المباراة"
            value={title}
            onChangeText={(v) => { setTitle(v); if (v.trim()) setErrors((e) => ({ ...e, title: "" })); }}
            placeholder="مثال: مباراة الجمعة المعتادة"
            accentColor={sc}
            error={errors.title}
            colors={colors}
          />

          <SoftInput
            label="وصف (اختياري)"
            value={description}
            onChangeText={setDescription}
            placeholder="أضف تفاصيل إضافية..."
            accentColor={sc}
            multiline
            colors={colors}
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>الموعد والمكان</Text>

          <View style={{ gap: 6 }}>
            <Text style={[styles.label, { color: colors.onSurface }]}>التاريخ</Text>
            {selectedDate === null && (
              <View style={[styles.dateOutOfRangeBadge, { backgroundColor: withAlpha(sc, 0.12) }]}>
                <Ionicons name="calendar-outline" size={14} color={sc} />
                <Text style={[styles.dateOutOfRangeText, { color: sc }]}>
                  التاريخ الحالي: {match.date} — اختر تاريخاً جديداً أدناه أو اتركه كما هو
                </Text>
              </View>
            )}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 4 }}>
              {days.map((d, i) => {
                const isSelected = selectedDate === i;
                return (
                  <Pressable
                    key={i}
                    style={[
                      styles.dateCard,
                      isSelected
                        ? { backgroundColor: sc }
                        : [neu.raisedSm, { backgroundColor: colors.surfaceContainerHigh }],
                    ]}
                    onPress={() => setSelectedDate(i)}
                  >
                    <Text style={[styles.dateDayName, { color: isSelected ? "#fff" : colors.mutedForeground }]}>
                      {DAY_LABELS[d.getDay()]}
                    </Text>
                    <Text style={[styles.dateNum, { color: isSelected ? "#fff" : colors.onSurface }]}>{d.getDate()}</Text>
                    <Text style={[styles.dateMonth, { color: isSelected ? "rgba(255,255,255,0.8)" : colors.mutedForeground }]}>
                      {MONTH_LABELS[d.getMonth()]?.slice(0, 3)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <View style={{ gap: 6 }}>
            <Text style={[styles.label, { color: colors.onSurface }]}>الوقت</Text>
            <View style={styles.timesGrid}>
              {TIMES.map((t) => (
                <Pressable
                  key={t}
                  style={[
                    styles.timeChip,
                    selectedTime === t
                      ? { backgroundColor: sc }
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
            <Text style={[styles.label, { color: colors.onSurface }]}>الملعب</Text>
            <View style={[
              styles.inputWrap,
              { backgroundColor: colors.surfaceContainerHigh, borderBottomColor: errors.venue ? colors.destructive : sc, borderBottomWidth: errors.venue ? 2 : 1 },
            ]}>
              <TextInput
                style={[styles.input, { color: colors.onSurface, fontFamily: "Cairo_600SemiBold" }]}
                value={venue}
                onChangeText={(v) => {
                  setVenue(v);
                  setShowVenueSuggestions(v.length > 0);
                  if (v.trim()) setErrors((e) => ({ ...e, venue: "" }));
                }}
                onBlur={() => { if (!venue.trim()) setErrors((e) => ({ ...e, venue: "أدخل اسم الملعب" })); }}
                placeholder="اسم الملعب..."
                placeholderTextColor={colors.mutedForeground}
                textAlign="right"
              />
            </View>
            {showVenueSuggestions && (
              <View style={[styles.suggestions, neu.raised, { backgroundColor: colors.surfaceContainerLow, borderRadius: 16 }]}>
                {VENUES.filter((v) => v.includes(venue)).map((v) => (
                  <Pressable key={v} style={styles.suggestion} onPress={() => { setVenue(v); setShowVenueSuggestions(false); }}>
                    <Ionicons name="location-outline" size={16} color={sc} />
                    <Text style={[styles.suggestionText, { color: colors.onSurface, fontFamily: "Cairo_400Regular" }]}>{v}</Text>
                  </Pressable>
                ))}
              </View>
            )}
            {errors.venue && <Text style={[styles.errorText, { color: colors.destructive }]}>{errors.venue}</Text>}
          </View>

          <SoftInput
            label="رابط موقع الملعب (اختياري)"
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
            accentColor={sc}
            error={venueUrlError}
            colors={colors}
            keyboardType="url"
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>الإعدادات</Text>

          {match.sport === "football" && (
            <View style={{ gap: 6 }}>
              <Text style={[styles.label, { color: colors.onSurface }]}>عدد اللاعبين</Text>
              <View style={[styles.counterRow, neu.inset as object, { backgroundColor: colors.surfaceContainerHigh, borderRadius: 18, padding: 8 }]}>
                <Pressable
                  style={[styles.counterBtn, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}
                  onPress={() => setMaxPlayers((p) => Math.max(2, p - 2))}
                >
                  <Ionicons name="remove" size={20} color={colors.onSurface} />
                </Pressable>
                <Text style={[styles.counterVal, { color: sc }]}>{maxPlayers}</Text>
                <Pressable
                  style={[styles.counterBtn, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}
                  onPress={() => setMaxPlayers((p) => Math.min(22, p + 2))}
                >
                  <Ionicons name="add" size={20} color={colors.onSurface} />
                </Pressable>
              </View>
            </View>
          )}

          {isPadelOrTennis && (
            <View style={[styles.fixedBadge, { backgroundColor: withAlpha(sc, 0.1) }]}>
              <Ionicons name="information-circle-outline" size={16} color={sc} />
              <Text style={[styles.fixedBadgeText, { color: sc }]}>
                عدد اللاعبين ثابت: {match.maxPlayers} لاعب
              </Text>
            </View>
          )}

          <View style={{ gap: 8 }}>
            <Text style={[styles.label, { color: colors.onSurface }]}>مستوى اللاعب</Text>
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
                        ? { backgroundColor: withAlpha(sc, 0.15), borderColor: sc, borderWidth: 1.5 }
                        : { backgroundColor: colors.surfaceContainerHigh },
                    ]}
                    onPress={() => setSkillLevel(lvl.key)}
                  >
                    <Text style={styles.skillChipEmoji}>{lvl.icon}</Text>
                    <Text style={[styles.skillChipText, { color: isSelected ? sc : colors.onSurface }]}>{lvl.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <SoftInput
            label="التكلفة لكل لاعب (ر.س)"
            value={cost}
            onChangeText={(v) => {
              setCost(v);
              if (!isNaN(Number(v)) && Number(v) >= 0) setErrors((e) => ({ ...e, cost: "" }));
            }}
            placeholder="0"
            accentColor={sc}
            keyboardType="numeric"
            error={errors.cost}
            colors={colors}
            onBlur={() => {
              if (isNaN(Number(cost)) || Number(cost) < 0) setErrors((e) => ({ ...e, cost: "أدخل مبلغ صحيح" }));
            }}
          />
        </View>

        <SportGradientButton
          label={saving ? "جاري الحفظ..." : "حفظ التعديلات"}
          gradientStart={sc}
          gradientEnd={sc + "AA"}
          onPress={handleSave}
          loading={saving}
          disabled={saving}
          style={{ marginTop: 8 }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  navHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  navTitle: { fontSize: 18, fontFamily: "Cairo_700Bold", lineHeight: 28 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },

  scroll: { paddingHorizontal: 20, gap: 0 },

  section: { gap: 16, paddingBottom: 20 },
  sectionTitle: { fontSize: 17, fontFamily: "Cairo_700Bold", textAlign: "right" },

  label: { fontSize: 14, fontFamily: "Cairo_700Bold", textAlign: "right" },
  inputWrap: {
    borderRadius: 14,
    borderBottomWidth: 1,
    borderBottomColor: "transparent",
    overflow: "hidden",
  },
  input: { paddingHorizontal: 16, paddingVertical: 14, fontSize: 15 },
  errorText: { fontSize: 12, fontFamily: "Cairo_400Regular", textAlign: "right" },

  dateOutOfRangeBadge: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, justifyContent: "flex-end" },
  dateOutOfRangeText: { fontSize: 12, fontFamily: "Cairo_400Regular", textAlign: "right", flex: 1 },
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

  fixedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    justifyContent: "flex-end",
  },
  fixedBadgeText: { fontSize: 14, fontFamily: "Cairo_600SemiBold" },

  skillChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  skillChipEmoji: { fontSize: 15 },
  skillChipText: { fontSize: 13, fontFamily: "Cairo_700Bold" },
});
