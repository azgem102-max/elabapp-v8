import { useColors } from "@/hooks/useColors";
import themeColors from "@/constants/colors";
import { neu, BG } from "@/constants/neu";
import { GlassScreenHeader } from "@/components/glass/GlassScreenHeader";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  I18nManager,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp, SkillLevel, SportType } from "@/context/AppContext";
import { api } from "@/services/api";
import { SurfaceCard } from "@/components/SurfaceCard";
import { SportGradientButton } from "@/components/SportGradientButton";

const NOTIF_KEY = "@elab_notif_settings";

const _tc = themeColors.light;
const SPORTS: { key: SportType; label: string; color: string; bg: string; icon: "football-outline" | "tennisball-outline" | "tennisball" }[] = [
  { key: "football", label: "كرة القدم", color: _tc.football, bg: _tc.footballContainer, icon: "football-outline" },
  { key: "padel", label: "بادل", color: _tc.padel, bg: _tc.padelContainer, icon: "tennisball-outline" },
  { key: "tennis", label: "تنس", color: _tc.tennis, bg: _tc.tennisContainer, icon: "tennisball" },
];

const LEVELS: SkillLevel[] = ["مبتدئ", "متوسط", "محترف"];

const SPORT_POSITIONS: Record<SportType, { key: string; label: string }[]> = {
  football: [
    { key: "حارس", label: "حارس المرمى" },
    { key: "مدافع", label: "مدافع" },
    { key: "وسط", label: "لاعب وسط" },
    { key: "مهاجم", label: "مهاجم" },
  ],
  padel: [
    { key: "يمين", label: "الجانب الأيمن" },
    { key: "يسار", label: "الجانب الأيسر" },
  ],
  tennis: [
    { key: "خط الخلفية", label: "خط الخلفية" },
    { key: "الشبكة", label: "لاعب الشبكة" },
  ],
};

function PillToggle({ value, onToggle, activeColor }: { value: boolean; onToggle: () => void; activeColor: string }) {
  const colors = useColors();
  const translateX = useRef(new Animated.Value(value ? 22 : 2)).current;

  useEffect(() => {
    Animated.spring(translateX, {
      toValue: value ? 22 : 2,
      useNativeDriver: true,
      damping: 15,
      stiffness: 200,
    }).start();
  }, [value]);

  return (
    <Pressable
      onPress={onToggle}
      style={[
        styles.pillTrack,
        { backgroundColor: value ? activeColor : colors.muted },
      ]}
      hitSlop={8}
    >
      <Animated.View style={[styles.pillThumb, { transform: [{ translateX }] }]} />
    </Pressable>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, setUser, logout } = useApp();
  const params = useLocalSearchParams<{ scrollToAbout?: string; openEdit?: string }>();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const [matchNotifs, setMatchNotifs] = useState(true);
  const [groupNotifs, setGroupNotifs] = useState(true);
  const [ratingNotifs, setRatingNotifs] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [reminderMinutes, setReminderMinutes] = useState(60);
  const [loaded, setLoaded] = useState(false);
  const [legalVisible, setLegalVisible] = useState(false);
  const [legalType, setLegalType] = useState<"terms" | "privacy">("terms");

  const [editProfileVisible, setEditProfileVisible] = useState(false);
  const [editNickname, setEditNickname] = useState(user?.nickname ?? "");
  const [nicknameFocused, setNicknameFocused] = useState(false);
  const [editLevels, setEditLevels] = useState<Partial<Record<SportType, SkillLevel>>>({});
  const [editPositions, setEditPositions] = useState<Partial<Record<SportType, string>>>({});
  const [editSports, setEditSports] = useState<SportType[]>(user?.sports ?? []);
  const [editAvatarUri, setEditAvatarUri] = useState<string | null>(user?.avatarUri ?? null);
  const [saving, setSaving] = useState(false);

  const scrollRef = useRef<ScrollView | null>(null);
  const [scrollToAbout, setScrollToAbout] = useState(params.scrollToAbout === "1");

  useEffect(() => {
    AsyncStorage.getItem(NOTIF_KEY).then((raw) => {
      if (raw) {
        try {
          const saved = JSON.parse(raw);
          if (typeof saved.matchNotifs === "boolean") setMatchNotifs(saved.matchNotifs);
          if (typeof saved.groupNotifs === "boolean") setGroupNotifs(saved.groupNotifs);
          if (typeof saved.ratingNotifs === "boolean") setRatingNotifs(saved.ratingNotifs);
          if (typeof saved.soundEnabled === "boolean") setSoundEnabled(saved.soundEnabled);
          if (typeof saved.reminderMinutes === "number") setReminderMinutes(saved.reminderMinutes);
        } catch { }
      }
      setLoaded(true);
    });
  }, []);

  function saveNotifSettings(patch: Partial<{ matchNotifs: boolean; groupNotifs: boolean; ratingNotifs: boolean; soundEnabled: boolean; reminderMinutes: number }>) {
    const next = { matchNotifs, groupNotifs, ratingNotifs, soundEnabled, reminderMinutes, ...patch };
    AsyncStorage.setItem(NOTIF_KEY, JSON.stringify(next));
  }

  function handleToggle(key: "matchNotifs" | "groupNotifs" | "ratingNotifs" | "soundEnabled") {
    const map = {
      matchNotifs: { state: matchNotifs, setter: setMatchNotifs },
      groupNotifs: { state: groupNotifs, setter: setGroupNotifs },
      ratingNotifs: { state: ratingNotifs, setter: setRatingNotifs },
      soundEnabled: { state: soundEnabled, setter: setSoundEnabled },
    };
    const { state, setter } = map[key];
    const next = !state;
    setter(next);
    saveNotifSettings({ [key]: next });
  }

  function openEditProfile() {
    setEditNickname(user?.nickname ?? "");
    const sports = user?.sports ?? [];
    setEditSports(sports);
    const levels: Partial<Record<SportType, SkillLevel>> = {};
    const positions: Partial<Record<SportType, string>> = {};
    for (const s of sports) {
      levels[s] = user?.sportProfiles[s]?.skillLevel ?? "متوسط";
      positions[s] = user?.sportProfiles[s]?.position ?? "";
    }
    setEditLevels(levels);
    setEditPositions(positions);
    setEditAvatarUri(user?.avatarUri ?? null);
    setEditProfileVisible(true);
  }

  const didOpenEdit = useRef(false);
  useEffect(() => {
    if (params.openEdit === "1" && user && !didOpenEdit.current) {
      didOpenEdit.current = true;
      openEditProfile();
    }
  }, [params.openEdit, user]);

  async function pickAvatar() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("صلاحية مطلوبة", "نحتاج إذن الوصول لمكتبة الصور لاختيار صورة البروفايل.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setEditAvatarUri(result.assets[0].uri);
    }
  }

  function toggleEditSport(sport: SportType) {
    setEditSports((prev) => {
      if (prev.includes(sport)) {
        if (prev.length <= 1) return prev;
        const next = prev.filter((s) => s !== sport);
        setEditLevels((lv) => { const c = { ...lv }; delete c[sport]; return c; });
        setEditPositions((pos) => { const c = { ...pos }; delete c[sport]; return c; });
        return next;
      } else {
        setEditLevels((lv) => ({ ...lv, [sport]: user?.sportProfiles[sport]?.skillLevel ?? "متوسط" }));
        setEditPositions((pos) => ({ ...pos, [sport]: user?.sportProfiles[sport]?.position ?? "" }));
        return [...prev, sport];
      }
    });
  }

  async function handleSaveProfile() {
    if (!user || !editNickname.trim()) return;
    setSaving(true);
    const updatedProfiles: Partial<Record<SportType, import("@/context/AppContext").SportProfile>> = {};
    for (const sport of editSports) {
      const skillLevel = editLevels[sport] ?? user.sportProfiles[sport]?.skillLevel ?? "متوسط";
      const position = editPositions[sport] ?? user.sportProfiles[sport]?.position ?? "";
      updatedProfiles[sport] = { sport, skillLevel, position };
    }
    const apiSportProfiles: Record<string, { sport: string; skillLevel: string; position: string }> = {};
    for (const sport of editSports) {
      apiSportProfiles[sport] = {
        sport,
        skillLevel: updatedProfiles[sport]!.skillLevel,
        position: updatedProfiles[sport]!.position,
      };
    }
    const primaryLevel = editSports.length > 0
      ? (editLevels[editSports[0]] ?? "متوسط")
      : "متوسط";
    try {
      const res = await api.updateProfile({
        name: editNickname.trim(),
        sports: editSports,
        skillLevel: primaryLevel,
        sportProfiles: apiSportProfiles,
        avatarUrl: editAvatarUri ?? null,
      });
      if (res.user) {
        const VALID_SPORTS_SET = new Set(["football", "padel", "tennis"]);
        const serverSports = (res.user.sports ?? []).filter((s) => VALID_SPORTS_SET.has(s)) as SportType[];
        const mergedProfiles: Partial<Record<SportType, import("@/context/AppContext").SportProfile>> = { ...updatedProfiles };
        if (serverSports.length > 0) {
          for (const sport of serverSports) {
            const serverSp = (res.user.sportProfiles ?? {})[sport];
            const skillLevel = serverSp?.skillLevel && ["مبتدئ", "متوسط", "محترف"].includes(serverSp.skillLevel)
              ? (serverSp.skillLevel as SkillLevel)
              : mergedProfiles[sport]?.skillLevel ?? primaryLevel;
            const position = serverSp?.position ?? mergedProfiles[sport]?.position ?? "";
            mergedProfiles[sport] = { sport, skillLevel, position };
          }
          for (const sport of (Object.keys(mergedProfiles) as SportType[])) {
            if (!serverSports.includes(sport)) delete mergedProfiles[sport];
          }
        }
        setUser({
          ...user,
          nickname: res.user.name ?? editNickname.trim(),
          sports: serverSports.length > 0 ? serverSports : editSports,
          sportProfiles: mergedProfiles,
          avatarUri: editAvatarUri,
          reliability: res.user.reliability,
          matchesPlayed: res.user.matchesPlayed,
          badges: (res.user.badges ?? []).filter((b) => ["artist", "rock", "bolt"].includes(b)) as import("@/context/AppContext").RatingType[],
          rating: res.user.rating ?? user.rating,
        });
      } else {
        setUser({ ...user, nickname: editNickname.trim(), sports: editSports, sportProfiles: updatedProfiles, avatarUri: editAvatarUri });
      }
      setEditProfileVisible(false);
    } catch {
      Alert.alert("خطأ", "فشل حفظ الملف الشخصي، تحقق من اتصالك بالإنترنت وحاول مجدداً");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    Alert.alert("تسجيل الخروج", "هل أنت متأكد أنك تريد تسجيل الخروج؟", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "تسجيل الخروج",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/" as Parameters<typeof router.replace>[0]);
        },
      },
    ]);
  }

  const notifItems = [
    { key: "matchNotifs" as const, label: "إشعارات المباريات", sub: "تذكيرات قبل المباراة", value: matchNotifs, color: colors.primary },
    { key: "groupNotifs" as const, label: "إشعارات المجموعات", sub: "طلبات انضمام وتحديثات", value: groupNotifs, color: colors.secondary },
    { key: "ratingNotifs" as const, label: "إشعارات التقييمات", sub: "عند تقييم أحد اللاعبين", value: ratingNotifs, color: colors.warning },
    { key: "soundEnabled" as const, label: "الصوت والاهتزاز", sub: "أصوات الإشعارات", value: soundEnabled, color: colors.tertiary },
  ];

  return (
    <View style={[styles.container, { backgroundColor: "transparent" }]}>
      <GlassScreenHeader style={{ paddingTop: topPad + 8, paddingBottom: 8 }}>
        <View style={styles.header}>
          <View style={{ width: 40 }} />
          <Text style={[styles.title, { color: colors.onSurface }]}>الإعدادات</Text>
          <Pressable
            onPress={() => router.back()}
            style={[styles.backBtn, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}
          >
            <Ionicons name={I18nManager.isRTL ? "chevron-forward" : "chevron-back"} size={22} color={colors.onSurface} />
          </Pressable>
        </View>
      </GlassScreenHeader>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.scroll, { paddingBottom: botPad + 24 }]}
        showsVerticalScrollIndicator={false}
        onLayout={() => {
          if (scrollToAbout) {
            setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 300);
            setScrollToAbout(false);
          }
        }}
      >
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>الإشعارات</Text>
        <SurfaceCard elevated style={{ backgroundColor: colors.surfaceContainerLow, padding: 4, borderRadius: 24 }}>
          {loaded && notifItems.map((item, i) => (
            <View key={item.key} style={styles.settingRow}>
              <PillToggle
                value={item.value}
                onToggle={() => handleToggle(item.key)}
                activeColor={item.color}
              />
              <View style={styles.settingText}>
                <Text style={[styles.settingLabel, { color: colors.onSurface }]}>{item.label}</Text>
                <Text style={[styles.settingSub, { color: colors.mutedForeground }]}>{item.sub}</Text>
              </View>
            </View>
          ))}
          {loaded && (
            <View style={[styles.settingRow]}>
              <View style={styles.reminderChips}>
                {([15, 60, 1440, 2880] as const).map((mins) => {
                  const label = mins === 15 ? "15 د" : mins === 60 ? "ساعة" : mins === 1440 ? "يوم" : "يومان";
                  const active = reminderMinutes === mins;
                  return (
                    <Pressable
                      key={mins}
                      onPress={() => { setReminderMinutes(mins); saveNotifSettings({ reminderMinutes: mins }); }}
                      style={[styles.reminderChip, active && { backgroundColor: colors.primary }]}
                    >
                      <Text style={[styles.reminderChipText, { color: active ? "#fff" : colors.mutedForeground }]}>{label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <View style={styles.settingText}>
                <Text style={[styles.settingLabel, { color: colors.onSurface }]}>التذكير قبل المباراة</Text>
                <Text style={[styles.settingSub, { color: colors.mutedForeground }]}>وقت التنبيه قبل بداية المباراة</Text>
              </View>
            </View>
          )}
        </SurfaceCard>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>الحساب</Text>
        <SurfaceCard elevated style={{ backgroundColor: colors.surfaceContainerLow, padding: 4, borderRadius: 24 }}>
          <Pressable style={styles.menuRow} onPress={openEditProfile}>
            <Ionicons name="chevron-back" size={16} color={colors.mutedForeground} />
            <Text style={[styles.menuLabel, { color: colors.onSurface }]}>تعديل الملف الشخصي</Text>
            <View style={[styles.menuIconBox, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}>
              <Ionicons name="person-outline" size={17} color={colors.primary} />
            </View>
          </Pressable>
        </SurfaceCard>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>عن التطبيق</Text>
        <SurfaceCard elevated style={{ backgroundColor: colors.surfaceContainerLow, padding: 4, borderRadius: 24 }}>
          <View style={[styles.versionRow]}>
            <View style={[styles.menuIconBox, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}>
              <Ionicons name="information-circle-outline" size={17} color={colors.secondary} />
            </View>
            <Text style={[styles.menuLabel, { color: colors.onSurface }]}>إصدار التطبيق</Text>
            <Text style={[styles.versionBadge, { color: colors.mutedForeground }]}>1.0.0</Text>
          </View>
          <View style={styles.tertiaryBtnRow}>
            <Pressable
              style={[styles.tertiaryBtn, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}
              onPress={() => { setLegalType("terms"); setLegalVisible(true); }}
            >
              <Ionicons name="document-text-outline" size={16} color={colors.secondary} />
              <Text style={[styles.tertiaryBtnText, { color: colors.secondary }]}>الشروط والأحكام</Text>
            </Pressable>
            <Pressable
              style={[styles.tertiaryBtn, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}
              onPress={() => { setLegalType("privacy"); setLegalVisible(true); }}
            >
              <Ionicons name="shield-outline" size={16} color={colors.secondary} />
              <Text style={[styles.tertiaryBtnText, { color: colors.secondary }]}>سياسة الخصوصية</Text>
            </Pressable>
          </View>
        </SurfaceCard>

        <Pressable
          style={[styles.logoutBtn, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={20} color={colors.destructive} />
          <Text style={[styles.logoutBtnText, { color: colors.destructive }]}>تسجيل الخروج</Text>
        </Pressable>
      </ScrollView>

      <Modal
        visible={editProfileVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditProfileVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View style={[styles.modalSheet, { backgroundColor: colors.surfaceContainerLow }]}>
            <LinearGradient
              colors={[colors.primaryContainer, BG]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.modalGlassHeader}
            >
              <View style={styles.modalHandleBar} />
              <View style={styles.modalHeaderRow}>
                <Pressable
                  onPress={() => setEditProfileVisible(false)}
                  style={[styles.closeBtn, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}
                >
                  <Ionicons name="close" size={20} color={colors.onSurface} />
                </Pressable>
                <Text style={[styles.modalTitle, { color: colors.onSurface }]}>تعديل الملف الشخصي</Text>
                <View style={{ width: 36 }} />
              </View>
            </LinearGradient>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalBody}
              keyboardShouldPersistTaps="handled"
            >
              <Pressable onPress={pickAvatar} style={styles.avatarPickerWrap}>
                <View style={[styles.avatarPickerCircle, neu.raised, { backgroundColor: colors.surfaceContainerHigh }]}>
                  {editAvatarUri ? (
                    <Image
                      source={{ uri: editAvatarUri }}
                      style={{ width: 80, height: 80, borderRadius: 40 }}
                    />
                  ) : (
                    <Text style={[styles.avatarPickerInitial, { color: colors.primary }]}>
                      {(editNickname || user?.nickname || "").charAt(0) || "؟"}
                    </Text>
                  )}
                </View>
                <View style={[styles.avatarPickerBadge, { backgroundColor: colors.primary }]}>
                  <Ionicons name="camera" size={14} color="#fff" />
                </View>
                <Text style={[styles.avatarPickerLabel, { color: colors.primary }]}>تغيير الصورة</Text>
              </Pressable>

              <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>الاسم المستعار</Text>
              <View
                style={[
                  styles.inputWrap,
                  nicknameFocused ? neu.inset : neu.raisedSm,
                  { backgroundColor: nicknameFocused ? colors.surfaceContainerHigh : colors.surfaceContainerLow, borderRadius: 18 },
                ]}
              >
                <TextInput
                  style={[styles.inputField, { color: colors.onSurface, fontFamily: "Cairo_600SemiBold" }]}
                  value={editNickname}
                  onChangeText={setEditNickname}
                  onFocus={() => setNicknameFocused(true)}
                  onBlur={() => setNicknameFocused(false)}
                  textAlign="right"
                  placeholder="الاسم المستعار"
                  placeholderTextColor={colors.mutedForeground}
                  maxLength={20}
                />
              </View>

              <Text style={[styles.inputLabel, { color: colors.mutedForeground, marginTop: 16 }]}>الألعاب الرياضية</Text>
              <View style={styles.chipsRow}>
                {SPORTS.map((sport) => {
                  const selected = editSports.includes(sport.key);
                  return (
                    <Pressable
                      key={sport.key}
                      onPress={() => toggleEditSport(sport.key)}
                      style={[
                        styles.sportChip,
                        selected ? neu.inset : neu.raisedSm,
                        { backgroundColor: selected ? sport.bg : colors.surfaceContainerLow },
                      ]}
                    >
                      <Ionicons
                        name={sport.icon}
                        size={16}
                        color={selected ? sport.color : colors.mutedForeground}
                      />
                      <Text style={[styles.sportChipText, { color: selected ? sport.color : colors.mutedForeground }]}>
                        {sport.label}
                      </Text>
                      {selected && (
                        <Ionicons name="checkmark-circle" size={14} color={sport.color} />
                      )}
                    </Pressable>
                  );
                })}
              </View>

              {editSports.map((sport) => {
                const sportDef = SPORTS.find((s) => s.key === sport);
                if (!sportDef) return null;
                const currentLevel = editLevels[sport] ?? "متوسط";
                const currentPosition = editPositions[sport] ?? "";
                const sportPositions = SPORT_POSITIONS[sport] ?? [];
                return (
                  <View key={sport} style={{ marginTop: 16, gap: 8 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, justifyContent: "flex-end" }}>
                      <Text style={[styles.inputLabel, { color: sportDef.color, marginBottom: 0 }]}>{sportDef.label}</Text>
                      <Ionicons name={sportDef.icon} size={16} color={sportDef.color} />
                    </View>
                    <Text style={[styles.inputLabel, { color: colors.mutedForeground, marginBottom: 4 }]}>مستوى المهارة</Text>
                    <View style={[styles.segmentedControl, neu.inset, { backgroundColor: colors.surfaceContainerHigh }]}>
                      {LEVELS.map((lv) => (
                        <Pressable
                          key={lv}
                          onPress={() => setEditLevels((prev) => ({ ...prev, [sport]: lv }))}
                          style={[
                            styles.segmentBtn,
                            currentLevel === lv && [neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }],
                          ]}
                        >
                          <Text style={[styles.segmentBtnText, { color: currentLevel === lv ? sportDef.color : colors.mutedForeground }]}>
                            {lv}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                    {sportPositions.length > 0 && (
                      <>
                        <Text style={[styles.inputLabel, { color: colors.mutedForeground, marginTop: 8, marginBottom: 4 }]}>المركز</Text>
                        <View style={[styles.chipsRow]}>
                          {sportPositions.map((pos) => {
                            const selected = currentPosition === pos.key;
                            return (
                              <Pressable
                                key={pos.key}
                                onPress={() => setEditPositions((prev) => ({ ...prev, [sport]: pos.key }))}
                                style={[
                                  styles.sportChip,
                                  selected ? [neu.inset, { backgroundColor: sportDef.bg }] : [neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }],
                                ]}
                              >
                                <Text style={[styles.sportChipText, { color: selected ? sportDef.color : colors.mutedForeground }]}>
                                  {pos.label}
                                </Text>
                                {selected && <Ionicons name="checkmark-circle" size={14} color={sportDef.color} />}
                              </Pressable>
                            );
                          })}
                        </View>
                      </>
                    )}
                  </View>
                );
              })}

              <SportGradientButton
                label={saving ? "جاري الحفظ..." : "حفظ التغييرات"}
                gradientStart={colors.primary}
                gradientEnd={colors.primaryLight}
                onPress={handleSaveProfile}
                disabled={saving || !editNickname.trim()}
                loading={saving}
                style={{ marginTop: 20 }}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={legalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setLegalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surfaceContainerLow, maxHeight: "90%" }]}>
            <LinearGradient
              colors={[colors.secondaryContainer ?? colors.primaryContainer, BG]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.modalGlassHeader}
            >
              <View style={styles.modalHandleBar} />
              <View style={styles.modalHeaderRow}>
                <Pressable
                  onPress={() => setLegalVisible(false)}
                  style={[styles.closeBtn, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}
                >
                  <Ionicons name="close" size={20} color={colors.onSurface} />
                </Pressable>
                <Text style={[styles.modalTitle, { color: colors.onSurface }]}>
                  {legalType === "terms" ? "الشروط والأحكام" : "سياسة الخصوصية"}
                </Text>
                <View style={{ width: 36 }} />
              </View>
            </LinearGradient>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.modalBody, { gap: 16 }]}>
              {legalType === "terms" ? (
                <>
                  <Text style={[styles.legalTitle, { color: colors.onSurface }]}>الشروط والأحكام</Text>
                  <Text style={[styles.legalText, { color: colors.onSurfaceVariant }]}>
                    مرحباً بك في تطبيق «العب». باستخدامك لهذا التطبيق، فإنك توافق على الالتزام بالشروط والأحكام التالية:
                  </Text>
                  <Text style={[styles.legalSection, { color: colors.onSurface }]}>1. الاستخدام المقبول</Text>
                  <Text style={[styles.legalText, { color: colors.onSurfaceVariant }]}>
                    يُسمح باستخدام التطبيق لأغراض التواصل الرياضي وتنظيم المباريات والتدريبات. يُحظر استخدام التطبيق بأي طريقة مخالفة للقانون أو مؤذية للآخرين.
                  </Text>
                  <Text style={[styles.legalSection, { color: colors.onSurface }]}>2. حساب المستخدم</Text>
                  <Text style={[styles.legalText, { color: colors.onSurfaceVariant }]}>
                    أنت مسؤول عن الحفاظ على أمان حسابك وكلمة مرورك. يُرجى إخطارنا فوراً في حالة الاشتباه باختراق حسابك.
                  </Text>
                  <Text style={[styles.legalSection, { color: colors.onSurface }]}>3. المحتوى</Text>
                  <Text style={[styles.legalText, { color: colors.onSurfaceVariant }]}>
                    يلتزم المستخدم بعدم نشر أي محتوى مسيء أو مخالف للآداب العامة. نحتفظ بالحق في إزالة أي محتوى مخالف وتعليق الحسابات المخالفة.
                  </Text>
                  <Text style={[styles.legalSection, { color: colors.onSurface }]}>4. المسؤولية</Text>
                  <Text style={[styles.legalText, { color: colors.onSurfaceVariant }]}>
                    التطبيق غير مسؤول عن أي أضرار قد تنشأ عن المباريات أو التدريبات المنظمة عبره. المستخدمون مسؤولون عن ترتيباتهم الخاصة.
                  </Text>
                  <Text style={[styles.legalText, { color: colors.mutedForeground, marginTop: 8 }]}>
                    آخر تحديث: أبريل 2026 — للاستفسار: terms@elab.app
                  </Text>
                </>
              ) : (
                <>
                  <Text style={[styles.legalTitle, { color: colors.onSurface }]}>سياسة الخصوصية</Text>
                  <Text style={[styles.legalText, { color: colors.onSurfaceVariant }]}>
                    نحن في تطبيق «العب» نلتزم بحماية بياناتك الشخصية وخصوصيتك. تشرح هذه السياسة كيفية جمع بياناتك واستخدامها وحمايتها.
                  </Text>
                  <Text style={[styles.legalSection, { color: colors.onSurface }]}>البيانات التي نجمعها</Text>
                  <Text style={[styles.legalText, { color: colors.onSurfaceVariant }]}>
                    • رقم الهاتف للتحقق من الهوية{"\n"}
                    • الاسم المستعار والرياضات المفضلة{"\n"}
                    • بيانات المباريات والمجموعات التي تشارك فيها
                  </Text>
                  <Text style={[styles.legalSection, { color: colors.onSurface }]}>كيف نستخدم بياناتك</Text>
                  <Text style={[styles.legalText, { color: colors.onSurfaceVariant }]}>
                    • لتشغيل خدمات التطبيق وتحسينها{"\n"}
                    • لإرسال الإشعارات المتعلقة بالمباريات والمجموعات{"\n"}
                    • لحماية أمان التطبيق ومنع الإساءة
                  </Text>
                  <Text style={[styles.legalSection, { color: colors.onSurface }]}>حماية البيانات</Text>
                  <Text style={[styles.legalText, { color: colors.onSurfaceVariant }]}>
                    • لا نشارك بياناتك مع أي طرف ثالث بدون إذنك{"\n"}
                    • يتم تخزين بياناتك بشكل آمن ومشفر{"\n"}
                    • يمكنك حذف حسابك وبياناتك في أي وقت
                  </Text>
                  <Text style={[styles.legalText, { color: colors.mutedForeground, marginTop: 8 }]}>
                    آخر تحديث: أبريل 2026 — للتواصل: privacy@elab.app
                  </Text>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  title: { fontSize: 20, fontFamily: "Cairo_700Bold", lineHeight: 30 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: { paddingHorizontal: 16, gap: 8 },
  sectionLabel: {
    fontSize: 12,
    fontFamily: "Cairo_600SemiBold",
    textAlign: "right",
    marginTop: 10,
    marginBottom: 4,
    letterSpacing: 0.3,
  },
  card: { borderRadius: 24, overflow: "hidden", padding: 4 },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 12,
  },
  settingText: { flex: 1, alignItems: "flex-end", gap: 2 },
  settingLabel: { fontSize: 15, fontFamily: "Cairo_600SemiBold", lineHeight: 24 },
  settingSub: { fontSize: 12, fontFamily: "Cairo_400Regular", lineHeight: 18 },
  pillTrack: {
    width: 46,
    height: 26,
    borderRadius: 13,
    justifyContent: "center",
  },
  pillThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#FFFFFF",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 12,
  },
  menuLabel: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Cairo_600SemiBold",
    textAlign: "right",
    lineHeight: 24,
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  versionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 12,
  },
  versionBadge: {
    fontSize: 13,
    fontFamily: "Cairo_600SemiBold",
    letterSpacing: 0.5,
  },
  tertiaryBtnRow: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 14,
    paddingBottom: 14,
    paddingTop: 4,
  },
  tertiaryBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 16,
  },
  tertiaryBtnText: {
    fontSize: 12,
    fontFamily: "Cairo_600SemiBold",
    lineHeight: 20,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
    borderRadius: 24,
    marginTop: 8,
  },
  logoutBtnText: {
    fontSize: 16,
    fontFamily: "Cairo_700Bold",
    lineHeight: 24,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    borderTopStartRadius: 28,
    borderTopEndRadius: 28,
    overflow: "hidden",
    maxHeight: "90%",
  },
  modalGlassHeader: {
    paddingTop: 12,
    paddingBottom: 16,
    paddingHorizontal: 20,
    gap: 10,
  },
  modalHandleBar: {
    width: 40,
    height: 4,
    backgroundColor: "rgba(33,37,41,0.2)",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 6,
  },
  modalHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: "Cairo_700Bold",
    lineHeight: 28,
  },
  modalBody: {
    padding: 20,
    paddingTop: 16,
    gap: 4,
  },
  inputLabel: {
    fontSize: 13,
    fontFamily: "Cairo_600SemiBold",
    textAlign: "right",
    marginBottom: 8,
  },
  inputWrap: { overflow: "hidden" },
  inputField: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  sportChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 50,
  },
  sportChipText: {
    fontSize: 13,
    fontFamily: "Cairo_700Bold",
  },
  segmentedControl: {
    flexDirection: "row",
    borderRadius: 50,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentBtnText: {
    fontSize: 13,
    fontFamily: "Cairo_700Bold",
  },
  reminderChips: {
    flexDirection: "row",
    gap: 6,
    flexWrap: "wrap",
  },
  reminderChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 50,
    backgroundColor: "rgba(214,211,196,0.4)",
  },
  reminderChipText: {
    fontSize: 12,
    fontFamily: "Cairo_700Bold",
  },
  legalTitle: {
    fontSize: 18,
    fontFamily: "Cairo_700Bold",
    textAlign: "right",
    lineHeight: 28,
  },
  legalSection: {
    fontSize: 15,
    fontFamily: "Cairo_700Bold",
    textAlign: "right",
    lineHeight: 24,
  },
  legalText: {
    fontSize: 14,
    fontFamily: "Cairo_400Regular",
    textAlign: "right",
    lineHeight: 24,
  },
  avatarPickerWrap: {
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  avatarPickerCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarPickerInitial: {
    fontSize: 32,
    fontFamily: "Cairo_700Bold",
  },
  avatarPickerBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    position: "absolute",
    top: 56,
    right: "50%",
    marginRight: -44,
  },
  avatarPickerLabel: {
    fontSize: 13,
    fontFamily: "Cairo_600SemiBold",
  },
});
