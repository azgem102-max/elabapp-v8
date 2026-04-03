import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { ApiMatch } from "@/services/api";
import { useColors } from "@/hooks/useColors";

export function MatchMapView({
  matches,
  onMatchPress,
}: {
  matches: ApiMatch[];
  onMatchPress: (item: ApiMatch) => void;
}) {
  const colors = useColors();

  return (
    <View style={styles.container}>
      <Ionicons name="map-outline" size={48} color={colors.mutedForeground} />
      <Text style={[styles.text, { color: colors.mutedForeground }]}>
        عرض الخريطة متاح فقط على التطبيق
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  text: {
    fontSize: 14,
    fontFamily: "Cairo_400Regular",
    textAlign: "center",
  },
});
