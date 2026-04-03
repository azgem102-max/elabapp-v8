import { useApp, Match, sportColor, sportLabel, formatDate } from "@/context/AppContext";
import { useActiveSport } from "@/context/SportFilterContext";
import { useColors } from "@/hooks/useColors";
import { neu } from "@/constants/neu";
import { getSportTheme } from "@/constants/sportTheme";
import { GlassScreenHeader } from "@/components/glass/GlassScreenHeader";
import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  Animated,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type IoniconsName = ComponentProps<typeof Ionicons>["name"];
type Colors = ReturnType<typeof useColors>;

function getCountdown(matchDate: Date, matchTime: string): string {
  const [hoursStr, minutesStr] = matchTime.split(":");
  const target = new Date(matchDate);
  target.setHours(parseInt(hoursStr ?? "0", 10), parseInt(minutesStr ?? "0", 10), 0, 0);
  const now = new Date();
  const diffMs = target.getTime() - now.getTime();
  if (diffMs <= 0) return "الآن";
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays > 0) {
    const remainHours = diffHours % 24;
    if (remainHours > 0) return `${diffDays} يوم و ${remainHours} ساعة`;
    return `${diffDays} يوم`;
  }
  if (diffHours > 0) {
    const remainMins = diffMins % 60;
    if (remainMins > 0) return `${diffHours} ساعة و ${remainMins} دقيقة`;
    return `${diffHours} ساعة`;
  }
  return `${diffMins} دقيقة`;
}

export default function MyMatchesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { matches, user, refreshMatches } = useApp();
  const currentUserId = user?.id ?? "";
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 84 : insets.bottom + 60;

  useFocusEffect(
    useCallback(() => {
      refreshMatches();
    }, [refreshMatches])
  );

  const myMatches = matches.filter((m) => m.joinedByCurrentUser);
  const upcoming = myMatches.filter((m) => m.status !== "completed");
  const past = myMatches.filter((m) => m.status === "completed");
  const organized = myMatches.filter((m) => m.organizerId === currentUserId);
  const displayed = tab === "upcoming" ? upcoming : past;

  const pastWithKnownAttendance = past.filter((m) =>
    m.players.some((p) => p.id === currentUserId && p.attendance !== "pending")
  );
  const totalPresent = pastWithKnownAttendance.filter((m) =>
    m.players.some((p) => p.id === currentUserId && p.attendance === "present")
  ).length;
  const attendanceRate = pastWithKnownAttendance.length > 0
    ? Math.round((totalPresent / pastWithKnownAttendance.length) * 100)
    : 0;

  const tabAnim = useRef(new Animated.Value(tab === "upcoming" ? 0 : 1)).current;
  useEffect(() => {
    Animated.spring(tabAnim, {
      toValue: tab === "upcoming" ? 0 : 1,
      useNativeDriver: false,
      tension: 80,
      friction: 10,
    }).start();
  }, [tab]);

  return (
    <View style={[styles.container, { backgroundColor: "transparent" }]}>
      <GlassScreenHeader style={{ paddingTop: topPad + 12, paddingHorizontal: 20, gap: 14, paddingBottom: 8 }}>
        <Text style={[styles.title, { color: colors.onSurface }]}>مبارياتي</Text>

        <View style={[styles.summaryBar, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}>
          <SummaryCell
            icon="calendar-outline"
            value={upcoming.length}
            label="قادمة"
            colors={colors}
            iconColor={colors.primary}
          />
          <View style={[styles.summaryDivider, { backgroundColor: colors.outline + "30" }]} />
          <SummaryCell
            icon="shield-outline"
            value={organized.length}
            label="كمنظّم"
            colors={colors}
            iconColor={colors.tertiary}
          />
          <View style={[styles.summaryDivider, { backgroundColor: colors.outline + "30" }]} />
          <SummaryCell
            icon="checkmark-circle-outline"
            value={`${attendanceRate}%`}
            label="الحضور"
            colors={colors}
            iconColor={colors.success}
          />
        </View>

        <View style={[styles.tabContainer, { backgroundColor: colors.surfaceContainerHigh }]}>
          <Animated.View
            style={[
              styles.tabIndicator,
              {
                backgroundColor: colors.primary,
                left: tabAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["3%", "53%"],
                }),
              },
            ]}
          />
          {[
            { key: "upcoming" as const, label: "القادمة", count: upcoming.length },
            { key: "past" as const, label: "السابقة", count: past.length },
          ].map((t) => (
            <Pressable
              key={t.key}
              style={styles.tabBtn}
              onPress={() => setTab(t.key)}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: tab === t.key ? "#fff" : colors.onSurfaceVariant },
                ]}
              >
                {t.label}
              </Text>
              <View
                style={[
                  styles.tabCountBadge,
                  {
                    backgroundColor:
                      tab === t.key ? "rgba(255,255,255,0.25)" : colors.surfaceContainerHigh,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabCountText,
                    { color: tab === t.key ? "#fff" : colors.onSurfaceVariant },
                  ]}
                >
                  {t.count}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      </GlassScreenHeader>

      <FlatList
        data={displayed}
        keyExtractor={(m) => m.id}
        contentContainerStyle={[styles.list, { paddingBottom: botPad }]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<EmptyState tab={tab} colors={colors} />}
        renderItem={({ item }) => (
          <MyMatchCard match={item} currentUserId={currentUserId} tab={tab} />
        )}
      />
    </View>
  );
}

function SummaryCell({
  icon,
  value,
  label,
  colors,
  iconColor,
}: {
  icon: IoniconsName;
  value: number | string;
  label: string;
  colors: Colors;
  iconColor: string;
}) {
  return (
    <View style={styles.summaryCell}>
      <Ionicons name={icon} size={16} color={iconColor} />
      <Text style={[styles.summaryCellValue, { color: colors.onSurface }]}>
        {value}
      </Text>
      <Text style={[styles.summaryCellLabel, { color: colors.mutedForeground }]}>
        {label}
      </Text>
    </View>
  );
}

function EmptyState({ tab, colors }: { tab: "upcoming" | "past"; colors: Colors }) {
  return (
    <View style={styles.empty}>
      <LinearGradient
        colors={[colors.primary + "18", colors.primary + "08"]}
        style={[styles.emptyIconWrap, neu.raised]}
      >
        <Ionicons
          name={tab === "upcoming" ? "calendar-outline" : "time-outline"}
          size={40}
          color={colors.primary}
        />
      </LinearGradient>
      <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>
        {tab === "upcoming" ? "لا توجد مباريات قادمة" : "لا توجد مباريات سابقة"}
      </Text>
      <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
        {tab === "upcoming"
          ? "انضم لمباراة أو أنشئ واحدة وابدأ رحلتك الرياضية"
          : "مباراتك المنتهية ستظهر هنا لمراجعة أدائك"}
      </Text>
      {tab === "upcoming" && (
        <Pressable
          style={[styles.emptyBtn, { overflow: "hidden" }]}
          onPress={() => router.push("/(tabs)/explore")}
        >
          <LinearGradient
            colors={[colors.primary, colors.primaryContainer]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.emptyBtnGrad}
          >
            <Ionicons name="search-outline" size={16} color="#fff" />
            <Text style={styles.emptyBtnText}>استعرض المباريات</Text>
          </LinearGradient>
        </Pressable>
      )}
    </View>
  );
}

function MyMatchCard({
  match,
  currentUserId,
  tab,
}: {
  match: Match;
  currentUserId: string;
  tab: "upcoming" | "past";
}) {
  const colors = useColors();
  const sc = sportColor(match.sport, colors);
  const theme = getSportTheme(match.sport);
  const paid = match.players.filter((p) => p.paymentStatus === "paid").length;
  const isOrganizer = match.organizerId === currentUserId;
  const isPast = tab === "past";
  const countdown = !isPast ? getCountdown(match.date, match.time) : null;

  if (isPast) {
    return (
      <Pressable
        style={[
          styles.cardPast,
          neu.raisedSm,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
        onPress={() =>
          router.push({ pathname: "/match-details", params: { id: match.id } })
        }
      >
        <View style={[styles.pastStripe, { backgroundColor: sc + "60" }]} />
        <View style={styles.pastContent}>
          <View style={styles.pastTop}>
            <View style={styles.pastBadges}>
              {isOrganizer && (
                <LinearGradient
                  colors={[colors.primary + "28", colors.primary + "12"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.orgBadgeGrad}
                >
                  <Ionicons name="star" size={10} color={colors.primary} />
                  <Text style={[styles.orgText, { color: colors.primary }]}>منظّم</Text>
                </LinearGradient>
              )}
              <View
                style={[styles.sportBadge, { backgroundColor: theme.badgeBackground }]}
              >
                <Text style={[styles.sportText, { color: sc }]}>
                  {sportLabel(match.sport)}
                </Text>
              </View>
              <View
                style={[
                  styles.statusBadgePast,
                  { backgroundColor: colors.muted },
                ]}
              >
                <Text
                  style={[styles.statusText, { color: colors.mutedForeground }]}
                >
                  منتهية
                </Text>
              </View>
            </View>
            <Text
              style={[styles.pastTitle, { color: colors.onSurface }]}
              numberOfLines={1}
            >
              {match.title}
            </Text>
          </View>

          <View style={styles.pastInfo}>
            <View style={styles.infoRow}>
              <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
                {formatDate(match.date)}
              </Text>
              <Ionicons name="calendar-outline" size={13} color={colors.mutedForeground} />
            </View>
            <View style={styles.infoRow}>
              <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
                {match.time}
              </Text>
              <Ionicons name="time-outline" size={13} color={colors.mutedForeground} />
            </View>
            <View style={styles.infoRow}>
              <Text
                style={[styles.infoText, { color: colors.mutedForeground }]}
                numberOfLines={1}
              >
                {match.venue}
              </Text>
              <Ionicons name="location-outline" size={13} color={colors.mutedForeground} />
            </View>
          </View>

          <View style={styles.pastFooter}>
            <View style={styles.pastStats}>
              <View
                style={[styles.miniStat, { backgroundColor: theme.infoBackground }]}
              >
                <Text style={[styles.miniStatNum, { color: colors.onSurface }]}>
                  {match.players.length}/{match.maxPlayers}
                </Text>
                <Text style={[styles.miniStatLabel, { color: colors.mutedForeground }]}>
                  لاعب
                </Text>
              </View>
              <View
                style={[styles.miniStat, { backgroundColor: theme.infoBackground }]}
              >
                <Text style={[styles.miniStatNum, { color: colors.success }]}>
                  {paid}
                </Text>
                <Text style={[styles.miniStatLabel, { color: colors.mutedForeground }]}>
                  دفع
                </Text>
              </View>
            </View>
            <Pressable
              style={[styles.rateBtn, { overflow: "hidden" }]}
              onPress={() =>
                router.push({
                  pathname: "/post-match-rating",
                  params: { id: match.id },
                })
              }
            >
              <LinearGradient
                colors={[colors.primary, colors.primaryContainer]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.rateBtnGradient}
              >
                <Ionicons name="star-outline" size={15} color="#fff" />
                <Text style={styles.rateBtnText}>تقييم اللاعبين</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      style={[styles.cardUpcoming, theme.containerStyle, { overflow: "hidden" }]}
      onPress={() =>
        router.push({ pathname: "/match-details", params: { id: match.id } })
      }
    >
      <LinearGradient
        colors={[sc + "28", sc + "10", theme.cardGradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.upcomingHeader}
      >
        <View style={styles.upcomingHeaderTop}>
          <View style={styles.upcomingBadges}>
            {isOrganizer && (
              <LinearGradient
                colors={[colors.primary + "40", colors.primary + "20"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.orgBadgeGrad}
              >
                <Ionicons name="star" size={10} color={colors.primary} />
                <Text style={[styles.orgText, { color: colors.primary }]}>منظّم</Text>
              </LinearGradient>
            )}
            <View style={[styles.sportBadge, { backgroundColor: sc + "25" }]}>
              <Text style={[styles.sportText, { color: sc }]}>
                {sportLabel(match.sport)}
              </Text>
            </View>
            <View
              style={[
                styles.statusBadgeUpcoming,
                {
                  backgroundColor:
                    match.status === "today" ? colors.tertiary + "25" : colors.primary + "20",
                },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  {
                    color:
                      match.status === "today" ? colors.tertiary : colors.primary,
                  },
                ]}
              >
                {match.status === "today" ? "اليوم" : "قادمة"}
              </Text>
            </View>
          </View>
          <Text
            style={[styles.upcomingTitle, { color: colors.onSurface }]}
            numberOfLines={1}
          >
            {match.title}
          </Text>
        </View>

        <View style={styles.countdownRow}>
          <View style={[styles.countdownChip, { backgroundColor: sc + "20" }]}>
            <Ionicons name="time-outline" size={14} color={sc} />
            <Text style={[styles.countdownText, { color: sc }]}>
              {countdown}
            </Text>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.upcomingBody}>
        <View style={styles.upcomingInfoCol}>
          <View style={styles.infoRow}>
            <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
              {formatDate(match.date)}
            </Text>
            <Ionicons name="calendar-outline" size={13} color={colors.mutedForeground} />
          </View>
          <View style={styles.infoRow}>
            <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
              {match.time}
            </Text>
            <Ionicons name="time-outline" size={13} color={colors.mutedForeground} />
          </View>
          <View style={styles.infoRow}>
            <Text
              style={[styles.infoText, { color: colors.mutedForeground }]}
              numberOfLines={1}
            >
              {match.venue}
            </Text>
            <Ionicons name="location-outline" size={13} color={colors.mutedForeground} />
          </View>
        </View>

        <View style={styles.upcomingRight}>
          <View style={styles.statsRow}>
            <View style={[styles.statBox, { backgroundColor: theme.infoBackground }]}>
              <Text style={[styles.statNum, { color: colors.onSurface }]}>
                {match.players.length}/{match.maxPlayers}
              </Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
                لاعب
              </Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: theme.infoBackground }]}>
              <Text style={[styles.statNum, { color: colors.success }]}>{paid}</Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
                دفع
              </Text>
            </View>
          </View>
          <Pressable
            style={[styles.detailsBtn, { backgroundColor: sc + "20" }]}
            onPress={() =>
              router.push({ pathname: "/match-details", params: { id: match.id } })
            }
          >
            <Text style={[styles.detailsBtnText, { color: sc }]}>التفاصيل</Text>
            <Ionicons name="chevron-back-outline" size={13} color={sc} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, gap: 14, paddingBottom: 8 },
  title: { fontSize: 26, fontFamily: "Cairo_700Bold", textAlign: "right", lineHeight: 36 },

  summaryBar: {
    flexDirection: "row",
    borderRadius: 20,
    padding: 14,
    alignItems: "center",
  },
  summaryCell: { flex: 1, alignItems: "center", gap: 4 },
  summaryCellValue: { fontSize: 18, fontFamily: "Cairo_700Bold" },
  summaryCellLabel: { fontSize: 11, fontFamily: "Cairo_400Regular" },
  summaryDivider: { width: 1, height: 36, marginHorizontal: 4 },

  tabContainer: {
    flexDirection: "row",
    borderRadius: 30,
    padding: 4,
    position: "relative",
  },
  tabIndicator: {
    position: "absolute",
    top: 4,
    width: "47%",
    bottom: 4,
    borderRadius: 26,
  },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    gap: 6,
    borderRadius: 26,
    zIndex: 1,
  },
  tabText: { fontSize: 13, fontFamily: "Cairo_700Bold" },
  tabCountBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
  },
  tabCountText: { fontSize: 11, fontFamily: "Cairo_700Bold" },

  list: { paddingHorizontal: 16, gap: 14, paddingTop: 8 },

  empty: { alignItems: "center", gap: 14, paddingTop: 70, paddingHorizontal: 24 },
  emptyIconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontSize: 17, fontFamily: "Cairo_700Bold", textAlign: "center" },
  emptySubtitle: {
    fontSize: 13,
    fontFamily: "Cairo_400Regular",
    textAlign: "center",
    lineHeight: 22,
  },
  emptyBtn: { borderRadius: 28, marginTop: 6 },
  emptyBtnGrad: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  emptyBtnText: { fontSize: 14, fontFamily: "Cairo_700Bold", color: "#fff" },

  cardUpcoming: { borderRadius: 24, overflow: "hidden" },
  upcomingHeader: { padding: 14, gap: 10 },
  upcomingHeaderTop: { gap: 6 },
  upcomingBadges: { flexDirection: "row", gap: 6, justifyContent: "flex-end" },
  upcomingTitle: { fontSize: 17, fontFamily: "Cairo_700Bold", textAlign: "right" },
  countdownRow: { flexDirection: "row", justifyContent: "flex-end" },
  countdownChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  countdownText: { fontSize: 12, fontFamily: "Cairo_700Bold" },
  upcomingBody: {
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  upcomingInfoCol: { gap: 6, flex: 1 },
  upcomingRight: { alignItems: "flex-end", gap: 10 },
  statsRow: { flexDirection: "row", gap: 8 },
  statBox: { width: 54, height: 54, borderRadius: 14, alignItems: "center", justifyContent: "center", gap: 2 },
  statNum: { fontSize: 16, fontFamily: "Cairo_700Bold" },
  statLabel: { fontSize: 10, fontFamily: "Cairo_400Regular" },
  detailsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  detailsBtnText: { fontSize: 12, fontFamily: "Cairo_700Bold" },

  cardPast: { borderRadius: 20, overflow: "hidden", flexDirection: "row" },
  pastStripe: { width: 4 },
  pastContent: { flex: 1, padding: 14, gap: 10 },
  pastTop: { gap: 6 },
  pastBadges: { flexDirection: "row", gap: 6, justifyContent: "flex-end" },
  pastTitle: { fontSize: 16, fontFamily: "Cairo_700Bold", textAlign: "right" },
  pastInfo: { gap: 5 },
  pastFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  pastStats: { flexDirection: "row", gap: 8 },
  miniStat: { width: 48, height: 48, borderRadius: 12, alignItems: "center", justifyContent: "center", gap: 2 },
  miniStatNum: { fontSize: 14, fontFamily: "Cairo_700Bold" },
  miniStatLabel: { fontSize: 9, fontFamily: "Cairo_400Regular" },

  rateBtn: { borderRadius: 22 },
  rateBtnGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  rateBtnText: { fontSize: 13, fontFamily: "Cairo_700Bold", color: "#fff" },

  orgBadgeGrad: {
    flexDirection: "row",
    gap: 4,
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 24,
  },
  orgText: { fontSize: 11, fontFamily: "Cairo_700Bold" },
  sportBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 24 },
  sportText: { fontSize: 11, fontFamily: "Cairo_700Bold" },
  statusBadgePast: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 24 },
  statusBadgeUpcoming: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 24 },
  statusText: { fontSize: 11, fontFamily: "Cairo_700Bold" },

  infoRow: { flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "flex-end" },
  infoText: { fontSize: 12, fontFamily: "Cairo_400Regular", lineHeight: 20 },
});
