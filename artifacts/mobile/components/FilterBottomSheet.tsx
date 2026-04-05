import React, { useCallback, useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { neu } from "@/constants/neu";

export type SkillLevel = "beginner" | "intermediate" | "advanced" | "professional";
export type TimeOfDay = "morning" | "afternoon" | "evening";

export interface MatchFilters {
  skillLevel: SkillLevel | null;
  timeOfDay: TimeOfDay | null;
  hasSpots: boolean;
}

interface FilterBottomSheetProps {
  visible: boolean;
  filters: MatchFilters;
  onChange: (filters: MatchFilters) => void;
  onClose: () => void;
}

const SCREEN_HEIGHT = Dimensions.get("window").height;

const SKILL_LEVELS: { key: SkillLevel; label: string; icon: string }[] = [
  { key: "beginner", label: "مبتدئ", icon: "🌱" },
  { key: "intermediate", label: "متوسط", icon: "⚡" },
  { key: "advanced", label: "متقدم", icon: "🔥" },
  { key: "professional", label: "احترافي", icon: "🏆" },
];

const TIME_OF_DAY: { key: TimeOfDay; label: string; icon: React.ComponentProps<typeof Ionicons>["name"] }[] = [
  { key: "morning", label: "صباح (5 - 12)", icon: "sunny-outline" },
  { key: "afternoon", label: "ظهراً (12 - 5م)", icon: "partly-sunny-outline" },
  { key: "evening", label: "مساء (5م - 12م)", icon: "moon-outline" },
];

export function FilterBottomSheet({ visible, filters, onChange, onClose }: FilterBottomSheetProps) {
  const colors = useColors();
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 70,
          friction: 12,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: SCREEN_HEIGHT,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, slideAnim, backdropOpacity]);

  const toggleSkillLevel = useCallback((key: SkillLevel) => {
    onChange({ ...filters, skillLevel: filters.skillLevel === key ? null : key });
  }, [filters, onChange]);

  const toggleTimeOfDay = useCallback((key: TimeOfDay) => {
    onChange({ ...filters, timeOfDay: filters.timeOfDay === key ? null : key });
  }, [filters, onChange]);

  const toggleHasSpots = useCallback(() => {
    onChange({ ...filters, hasSpots: !filters.hasSpots });
  }, [filters, onChange]);

  const resetAll = useCallback(() => {
    onChange({ skillLevel: null, timeOfDay: null, hasSpots: false });
  }, [onChange]);

  const activeCount = [
    filters.skillLevel !== null,
    filters.timeOfDay !== null,
    filters.hasSpots,
  ].filter(Boolean).length;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.container}>
        <Animated.View
          style={[styles.backdrop, { opacity: backdropOpacity }]}
          pointerEvents={visible ? "auto" : "none"}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surfaceContainerLow,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.mutedForeground + "40" }]} />

          <View style={styles.header}>
            <Pressable
              onPress={resetAll}
              style={[styles.resetBtn, { opacity: activeCount > 0 ? 1 : 0.4 }]}
              disabled={activeCount === 0}
            >
              <Text style={[styles.resetBtnText, { color: colors.destructive }]}>مسح الكل</Text>
            </Pressable>

            <Text style={[styles.headerTitle, { color: colors.onSurface }]}>تصفية متقدمة</Text>

            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <Ionicons name="close" size={22} color={colors.onSurfaceVariant} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Ionicons name="stats-chart-outline" size={18} color={colors.primary} />
                <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>مستوى اللاعب</Text>
              </View>
              <View style={styles.optionsRow}>
                {SKILL_LEVELS.map(({ key, label, icon }) => {
                  const isActive = filters.skillLevel === key;
                  return (
                    <Pressable
                      key={key}
                      style={[
                        styles.optionChip,
                        isActive
                          ? [neu.inset, { backgroundColor: colors.primaryContainer }]
                          : [neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }],
                      ]}
                      onPress={() => toggleSkillLevel(key)}
                    >
                      <Text style={styles.optionEmoji}>{icon}</Text>
                      <Text
                        style={[
                          styles.optionLabel,
                          { color: isActive ? colors.primary : colors.onSurfaceVariant },
                        ]}
                      >
                        {label}
                      </Text>
                      {isActive && (
                        <Ionicons name="checkmark-circle" size={14} color={colors.primary} />
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.surfaceContainerHigh }]} />

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Ionicons name="time-outline" size={18} color={colors.primary} />
                <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>الفترة الزمنية</Text>
              </View>
              <View style={styles.optionsColumn}>
                {TIME_OF_DAY.map(({ key, label, icon }) => {
                  const isActive = filters.timeOfDay === key;
                  return (
                    <Pressable
                      key={key}
                      style={[
                        styles.optionRow,
                        isActive
                          ? [neu.inset, { backgroundColor: colors.primaryContainer }]
                          : [neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }],
                      ]}
                      onPress={() => toggleTimeOfDay(key)}
                    >
                      <View style={styles.optionRowLeft}>
                        {isActive ? (
                          <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                        ) : (
                          <Ionicons name="ellipse-outline" size={20} color={colors.mutedForeground} />
                        )}
                      </View>
                      <Ionicons name={icon} size={18} color={isActive ? colors.primary : colors.onSurfaceVariant} />
                      <Text
                        style={[
                          styles.optionRowLabel,
                          { color: isActive ? colors.primary : colors.onSurfaceVariant },
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.surfaceContainerHigh }]} />

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Ionicons name="people-outline" size={18} color={colors.primary} />
                <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>الأماكن الشاغرة</Text>
              </View>
              <Pressable
                style={[
                  styles.optionRow,
                  filters.hasSpots
                    ? [neu.inset, { backgroundColor: (colors as unknown as Record<string, string>)["successContainer"] ?? (colors.success + "18") }]
                    : [neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }],
                ]}
                onPress={toggleHasSpots}
              >
                <View style={styles.optionRowLeft}>
                  {filters.hasSpots ? (
                    <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                  ) : (
                    <Ionicons name="ellipse-outline" size={20} color={colors.mutedForeground} />
                  )}
                </View>
                <Ionicons name="person-add-outline" size={18} color={filters.hasSpots ? colors.success : colors.onSurfaceVariant} />
                <Text
                  style={[
                    styles.optionRowLabel,
                    { color: filters.hasSpots ? colors.success : colors.onSurfaceVariant },
                  ]}
                >
                  مباريات بأماكن متاحة فقط
                </Text>
              </Pressable>
            </View>

            <View style={{ height: 32 }} />
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  sheet: {
    borderTopStartRadius: 28,
    borderTopEndRadius: 28,
    maxHeight: SCREEN_HEIGHT * 0.75,
    paddingTop: 12,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 17,
    fontFamily: "Cairo_700Bold",
    textAlign: "center",
  },
  resetBtn: {
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  resetBtnText: {
    fontSize: 14,
    fontFamily: "Cairo_600SemiBold",
  },
  closeBtn: {
    padding: 4,
  },
  body: {
    flexGrow: 0,
  },
  bodyContent: {
    paddingHorizontal: 20,
    gap: 4,
  },
  section: {
    gap: 12,
    paddingVertical: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontFamily: "Cairo_700Bold",
  },
  optionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  optionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 24,
  },
  optionEmoji: {
    fontSize: 16,
  },
  optionLabel: {
    fontSize: 14,
    fontFamily: "Cairo_600SemiBold",
  },
  optionsColumn: {
    gap: 10,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 18,
  },
  optionRowLeft: {
    marginRight: "auto",
  },
  optionRowLabel: {
    fontSize: 14,
    fontFamily: "Cairo_600SemiBold",
    flex: 1,
    textAlign: "right",
  },
  divider: {
    height: 1,
    marginHorizontal: -20,
  },
});
