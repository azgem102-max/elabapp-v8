import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import type { MatchFilters } from "./FilterBottomSheet";

const SKILL_LEVEL_LABELS: Record<string, string> = {
  beginner: "مبتدئ 🌱",
  intermediate: "متوسط ⚡",
  advanced: "متقدم 🔥",
  professional: "احترافي 🏆",
};

const TIME_OF_DAY_LABELS: Record<string, string> = {
  morning: "صباح ☀️",
  afternoon: "ظهراً 🌤",
  evening: "مساء 🌙",
};

interface ActiveFilterChipsProps {
  filters: MatchFilters;
  onRemoveSkillLevel: () => void;
  onRemoveTimeOfDay: () => void;
  onRemoveHasSpots: () => void;
}

export function ActiveFilterChips({
  filters,
  onRemoveSkillLevel,
  onRemoveTimeOfDay,
  onRemoveHasSpots,
}: ActiveFilterChipsProps) {
  const colors = useColors();

  const chips: { label: string; onRemove: () => void; key: string }[] = [];

  if (filters.skillLevel) {
    chips.push({
      key: "skill",
      label: SKILL_LEVEL_LABELS[filters.skillLevel] ?? filters.skillLevel,
      onRemove: onRemoveSkillLevel,
    });
  }

  if (filters.timeOfDay) {
    chips.push({
      key: "time",
      label: TIME_OF_DAY_LABELS[filters.timeOfDay] ?? filters.timeOfDay,
      onRemove: onRemoveTimeOfDay,
    });
  }

  if (filters.hasSpots) {
    chips.push({
      key: "spots",
      label: "أماكن متاحة",
      onRemove: onRemoveHasSpots,
    });
  }

  if (chips.length === 0) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {chips.map((chip) => (
        <View
          key={chip.key}
          style={[styles.chip, { backgroundColor: colors.primaryContainer }]}
        >
          <Text style={[styles.chipLabel, { color: colors.primary }]}>{chip.label}</Text>
          <Pressable onPress={chip.onRemove} hitSlop={6} style={styles.removeBtn}>
            <Ionicons name="close-circle" size={16} color={colors.primary} />
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: 8,
    paddingRight: 4,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 24,
  },
  chipLabel: {
    fontSize: 13,
    fontFamily: "Cairo_600SemiBold",
  },
  removeBtn: {
    marginLeft: 2,
  },
});
