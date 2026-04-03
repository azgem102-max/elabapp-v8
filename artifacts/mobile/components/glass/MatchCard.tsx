import React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

import { getSportTheme } from "@/constants/sportTheme";
import { typography } from "@/constants/typography";
import { useColors } from "@/hooks/useColors";
import { LiquidProgressBar } from "@/components/glass/LiquidProgressBar";
import type { Match } from "@/context/AppContext";

const SPORT_LABELS: Record<string, string> = {
  football: "كرة القدم",
  padel: "بادل",
  tennis: "تنس",
};

const STATUS_LABELS: Record<string, string> = {
  upcoming: "قادمة",
  today: "اليوم",
  completed: "منتهية",
};

interface MatchCardProps {
  match: Match;
  onPress?: () => void;
  style?: ViewStyle;
  showScore?: boolean;
  scoreHome?: number;
  scoreAway?: number;
}

export function MatchCard({
  match,
  onPress,
  style,
  showScore = false,
  scoreHome,
  scoreAway,
}: MatchCardProps) {
  const colors = useColors();
  const theme = getSportTheme(match.sport);

  const matchTime = match.time ?? "";
  const joined = match.playerCount ?? match.players?.length ?? 0;
  const max = match.maxPlayers ?? 0;
  const remaining = max - joined;
  const pct = max > 0 ? joined / max : 0;
  const isFull = joined >= max;
  const isToday = match.status === "today";

  const dateStr = match.date
    ? new Date(match.date).toLocaleDateString("ar-SA", {
        weekday: "short",
        month: "short",
        day: "numeric",
      })
    : "";

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.wrapper,
        { opacity: pressed ? 0.93 : 1 },
        style,
      ]}
    >
      <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
        <LinearGradient
          colors={[theme.cardGradientStart, theme.cardGradientEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientHeader}
        />
        <View style={[styles.sportAccent, { backgroundColor: theme.primary }]} />

        <View style={styles.content}>
          <View style={styles.topRow}>
            <View
              style={[
                styles.categoryPill,
                { backgroundColor: theme.badgeBackground },
              ]}
            >
              <View style={[styles.sportDot, { backgroundColor: theme.primary }]} />
              <Text
                style={[
                  styles.categoryPillText,
                  { color: theme.primary },
                ]}
              >
                {SPORT_LABELS[match.sport] ?? match.sport}
              </Text>
            </View>

            <View style={styles.badgeRow}>
              {isToday && (
                <View style={[styles.todayPill, { backgroundColor: colors.tertiary + "22" }]}>
                  <Text style={[styles.todayPillText, { color: colors.tertiary }]}>اليوم</Text>
                </View>
              )}

              {(match.sport === "padel" || match.sport === "tennis") && match.matchFormat && (
                <View
                  style={[
                    styles.statusPill,
                    { backgroundColor: theme.primaryContainer },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusPillText,
                      { color: theme.badgeForeground },
                    ]}
                  >
                    {match.matchFormat === "single" ? "فردي" : "مزدوج"}
                  </Text>
                </View>
              )}

              {match.status && match.status !== "upcoming" && !isToday && (
                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: colors.muted,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusPillText,
                      { color: colors.mutedForeground },
                    ]}
                  >
                    {STATUS_LABELS[match.status] ?? match.status}
                  </Text>
                </View>
              )}
            </View>
          </View>

          <Text style={[styles.title, { color: colors.onSurface }]} numberOfLines={1}>
            {match.title}
          </Text>

          {showScore && scoreHome !== undefined && scoreAway !== undefined ? (
            <View style={styles.scoreRow}>
              <Text style={[styles.score, { color: theme.primary }]}>
                {scoreHome}
              </Text>
              <Text style={[styles.scoreSep, { color: colors.mutedForeground }]}>
                —
              </Text>
              <Text style={[styles.score, { color: theme.primary }]}>
                {scoreAway}
              </Text>
            </View>
          ) : (
            <View style={[styles.infoCard, { backgroundColor: theme.infoBackground }]}>
              <View style={styles.infoRow}>
                <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
                  {matchTime}
                </Text>
                <Ionicons name="time-outline" size={13} color={colors.mutedForeground} />
              </View>
              {dateStr ? (
                <View style={styles.infoRow}>
                  <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
                    {dateStr}
                  </Text>
                  <Ionicons name="calendar-outline" size={13} color={colors.mutedForeground} />
                </View>
              ) : null}
              <View style={styles.infoRow}>
                <Text style={[styles.infoText, { color: colors.mutedForeground }]} numberOfLines={1}>
                  {match.venue}
                </Text>
                <Ionicons name="location-outline" size={13} color={colors.mutedForeground} />
              </View>
            </View>
          )}

          <View style={styles.bottomRow}>
            <View style={styles.spotsSection}>
              <View style={styles.spotsTextRow}>
                <Text style={[styles.spotsRemaining, { color: isFull ? colors.destructive : colors.success }]}>
                  {isFull ? "مكتملة" : `${remaining} مكان`}
                </Text>
                <Text style={[styles.spotsTotal, { color: colors.onSurfaceVariant }]}>
                  {joined}/{max}
                </Text>
              </View>
              <LiquidProgressBar progress={Math.min(pct, 1)} sport={match.sport} height={6} />
            </View>

            <View style={styles.costCol}>
              <Text style={[styles.costValue, { color: colors.onSurface }]}>
                {match.cost}{" "}
                <Text style={[styles.costUnit, { color: colors.onSurfaceVariant }]}>ر.س</Text>
              </Text>
            </View>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: 16,
    overflow: "hidden",
  },
  card: {
    borderRadius: 16,
    flexDirection: "row",
    overflow: "hidden",
    minHeight: 130,
    position: "relative",
  },
  gradientHeader: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.35,
  },
  sportAccent: {
    width: 4,
    borderTopStartRadius: 16,
    borderBottomStartRadius: 16,
  },
  content: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 6,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  categoryPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 100,
  },
  sportDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  categoryPillText: {
    ...typography.labelSm,
    textAlign: "center",
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 100,
  },
  statusPillText: {
    ...typography.labelSm,
    textAlign: "center",
  },
  todayPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 100,
  },
  todayPillText: {
    ...typography.labelSm,
    fontFamily: "Cairo_700Bold",
  },
  title: {
    ...typography.headlineSm,
    textAlign: "right",
  },
  scoreRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    justifyContent: "flex-end",
  },
  score: {
    ...typography.displaySm,
    textAlign: "center",
  },
  scoreSep: {
    ...typography.headline,
    textAlign: "center",
  },
  infoCard: {
    borderRadius: 12,
    padding: 10,
    gap: 6,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    justifyContent: "flex-end",
  },
  infoText: {
    ...typography.bodySm,
    textAlign: "right",
    flex: 1,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 2,
  },
  spotsSection: {
    flex: 1,
    gap: 4,
  },
  spotsTextRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  spotsRemaining: {
    fontSize: 12,
    fontFamily: "Cairo_700Bold",
  },
  spotsTotal: {
    fontSize: 11,
    fontFamily: "Cairo_600SemiBold",
  },
  costCol: {
    alignItems: "flex-end",
  },
  costValue: {
    fontSize: 16,
    fontFamily: "Cairo_700Bold",
    lineHeight: 22,
  },
  costUnit: {
    fontSize: 11,
    fontFamily: "Cairo_400Regular",
  },
});
