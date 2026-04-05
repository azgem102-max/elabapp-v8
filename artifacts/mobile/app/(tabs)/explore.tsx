import { useApp, SportType, sportColor, sportLabel, formatDate, Match } from "@/context/AppContext";
import { PositionPickerModal } from "@/components/PositionPickerModal";
import { FilterBottomSheet, MatchFilters } from "@/components/FilterBottomSheet";
import { ActiveFilterChips } from "@/components/ActiveFilterChips";
import { HighlightText } from "@/components/HighlightText";
import { useActiveSport } from "@/context/SportFilterContext";
import { api, ApiMatch } from "@/services/api";
import { useColors } from "@/hooks/useColors";
import { neu } from "@/constants/neu";
import { getSportTheme } from "@/constants/sportTheme";
import { GlassScreenHeader } from "@/components/glass/GlassScreenHeader";
import { GlassInput } from "@/components/glass/GlassInput";
import { LiquidProgressBar } from "@/components/glass/LiquidProgressBar";
import { MatchMapView } from "@/components/MapWrapper";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Sport = "all" | SportType;
type VisibilityFilter = "all" | "public" | "private";
type DateFilter = "all" | "today" | "tomorrow" | "thisWeek";
type ViewMode = "list" | "map";

const SPORT_FILTERS: { key: Sport; label: string; emoji: string }[] = [
  { key: "all", label: "الكل", emoji: "🎯" },
  { key: "football", label: "كرة القدم", emoji: "⚽" },
  { key: "padel", label: "بادل", emoji: "🏓" },
  { key: "tennis", label: "تنس", emoji: "🎾" },
];

const DATE_FILTERS: { key: DateFilter; label: string; icon: React.ComponentProps<typeof Ionicons>["name"] }[] = [
  { key: "all", label: "كل الأوقات", icon: "calendar-outline" },
  { key: "today", label: "اليوم", icon: "today-outline" },
  { key: "tomorrow", label: "غداً", icon: "sunny-outline" },
  { key: "thisWeek", label: "هذا الأسبوع", icon: "calendar-clear-outline" },
];

const VISIBILITY_FILTERS: { key: VisibilityFilter; label: string }[] = [
  { key: "all", label: "الكل" },
  { key: "public", label: "عامة" },
  { key: "private", label: "خاصة" },
];

function toArabicNumeral(n: number): string {
  return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}

function SkeletonCard({ colors }: { colors: ReturnType<typeof useColors> }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 900, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [anim]);

  const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });

  return (
    <Animated.View style={[skStyles.card, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow, opacity }]}>
      <View style={skStyles.topRow}>
        <View style={[skStyles.badge, { backgroundColor: colors.surfaceContainerHigh }]} />
        <View style={[skStyles.badgeSmall, { backgroundColor: colors.surfaceContainerHigh }]} />
      </View>
      <View style={[skStyles.title, { backgroundColor: colors.surfaceContainerHigh }]} />
      <View style={[skStyles.infoRow, { backgroundColor: colors.surfaceContainerHigh }]} />
      <View style={skStyles.bottomRow}>
        <View style={[skStyles.pill, { backgroundColor: colors.surfaceContainerHigh }]} />
        <View style={[skStyles.btn, { backgroundColor: colors.surfaceContainerHigh }]} />
      </View>
    </Animated.View>
  );
}

const skStyles = StyleSheet.create({
  card: { borderRadius: 24, padding: 14, gap: 10, marginBottom: 14 },
  topRow: { flexDirection: "row", justifyContent: "space-between" },
  badge: { width: 80, height: 26, borderRadius: 24 },
  badgeSmall: { width: 55, height: 26, borderRadius: 24 },
  title: { height: 20, borderRadius: 10, width: "70%" },
  infoRow: { height: 40, borderRadius: 14 },
  bottomRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  pill: { width: 90, height: 28, borderRadius: 24 },
  btn: { width: 70, height: 34, borderRadius: 24 },
});

function AnimatedMatchCard({
  item,
  index,
  colors,
  onPress,
  onJoin,
  searchQuery,
}: {
  item: ApiMatch;
  index: number;
  colors: ReturnType<typeof useColors>;
  onPress: (item: ApiMatch) => void;
  onJoin: (item: { id: string; title: string; isPublic?: boolean; sport: SportType }) => void;
  searchQuery?: string;
}) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 350,
      delay: Math.min(index * 60, 300),
      useNativeDriver: true,
    }).start();
  }, []);

  const opacity = anim;
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] });

  function isPrivateMatch(m: ApiMatch): boolean {
    return !m.isPublic || !!m.invitedGroupId;
  }

  const sc = sportColor(item.sport, colors);
  const theme = getSportTheme(item.sport as SportType);
  const filled = item.playerCount ?? 0;
  const total = item.maxPlayers;
  const remaining = total - filled;
  const isFull = filled >= total;
  const isJoined = item.joinedByCurrentUser ?? false;
  const isPrivate = isPrivateMatch(item);
  const fillPercent = Math.min(filled / total, 1);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      <Pressable
        style={[styles.matchCard, theme.containerStyle, { overflow: "hidden" }]}
        onPress={() => onPress(item)}
      >
        <LinearGradient
          colors={[theme.cardGradientStart, theme.cardGradientEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.matchCardTop}>
          <View style={[styles.sportBadge, { backgroundColor: theme.badgeBackground }]}>
            <View style={[styles.sportDot, { backgroundColor: sc }]} />
            <Text style={[styles.sportBadgeText, { color: sc }]}>{sportLabel(item.sport)}</Text>
          </View>
          <View style={styles.badgeRow}>
            {isFull && (
              <View style={[styles.fullBadge, { backgroundColor: colors.destructive + "22" }]}>
                <Ionicons name="alert-circle" size={12} color={colors.destructive} />
                <Text style={[styles.fullBadgeText, { color: colors.destructive }]}>ممتلئة</Text>
              </View>
            )}
            {isPrivate ? (
              <View style={[styles.publicBadge, { backgroundColor: colors.mutedForeground + "18" }]}>
                <Ionicons name="lock-closed-outline" size={11} color={colors.mutedForeground} />
                <Text style={[styles.publicBadgeText, { color: colors.mutedForeground }]}>خاص</Text>
              </View>
            ) : (
              <View style={[styles.publicBadge, { backgroundColor: colors.success + "18" }]}>
                <Ionicons name="globe-outline" size={11} color={colors.success} />
                <Text style={[styles.publicBadgeText, { color: colors.success }]}>عام</Text>
              </View>
            )}
          </View>
        </View>

        <HighlightText
          text={item.title}
          query={searchQuery ?? ""}
          style={[styles.matchCardTitle, { color: colors.onSurface }]}
          highlightStyle={{ fontFamily: "Cairo_700Bold", backgroundColor: "rgba(255,200,0,0.35)" }}
          numberOfLines={1}
        />

        <View style={[styles.matchInfoRow, { backgroundColor: theme.infoBackground }]}>
          <View style={styles.infoItem}>
            <Ionicons name="calendar-outline" size={13} color={colors.mutedForeground} />
            <Text style={[styles.matchInfoText, { color: colors.mutedForeground }]}>{formatDate(new Date(item.date))}</Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="time-outline" size={13} color={colors.mutedForeground} />
            <Text style={[styles.matchInfoText, { color: colors.mutedForeground }]}>{item.time}</Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="location-outline" size={13} color={colors.mutedForeground} />
            <HighlightText
              text={item.venue}
              query={searchQuery ?? ""}
              style={[styles.matchInfoText, { color: colors.mutedForeground }]}
              highlightStyle={{ fontFamily: "Cairo_700Bold", backgroundColor: "rgba(255,200,0,0.35)" }}
              numberOfLines={1}
            />
          </View>
        </View>

        <View style={styles.playerBarContainer}>
          <View style={{ flex: 1 }}>
            <LiquidProgressBar
              progress={fillPercent}
              sport={item.sport as SportType}
              height={6}
            />
          </View>
          <Text style={[styles.playerBarText, { color: isFull ? colors.destructive : colors.onSurfaceVariant }]}>
            {toArabicNumeral(filled)}/{toArabicNumeral(total)} لاعب
          </Text>
        </View>

        <View style={styles.matchCardBottom}>
          <View style={styles.costContainer}>
            <Text style={[styles.costLabel, { color: colors.onSurfaceVariant }]}>التكلفة</Text>
            <Text style={[styles.costValue, { color: colors.onSurface }]}>
              {toArabicNumeral(item.cost)}{" "}
              <Text style={[styles.costUnit, { color: colors.onSurfaceVariant }]}>ر.س</Text>
            </Text>
          </View>

          <View style={styles.matchCardBottomRight}>
            {item.organizerName ? (
              <View style={styles.organizerRow}>
                <Text style={[styles.organizerName, { color: colors.mutedForeground }]} numberOfLines={1}>
                  {item.organizerName}
                </Text>
                <Ionicons name="person-circle-outline" size={12} color={colors.mutedForeground} />
              </View>
            ) : null}

            <View style={styles.spotsAndAction}>
              {!item.invitedGroupId && (
                <View style={[styles.spotsPill, { backgroundColor: isFull ? colors.destructive + "15" : colors.success + "15" }]}>
                  <Text style={[styles.spotsText, { color: isFull ? colors.destructive : colors.success }]}>
                    {isFull ? "مكتملة" : `${toArabicNumeral(remaining)} متبقي`}
                  </Text>
                </View>
              )}

              {item.invitedGroupId ? (
                <Pressable
                  style={[styles.joinBtn, { overflow: "hidden" }]}
                  onPress={() => onPress(item)}
                >
                  <LinearGradient
                    colors={[colors.primary, colors.primaryContainer]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.joinBtnGradient}
                  >
                    <Text style={[styles.joinBtnText, { color: "#fff" }]}>عرض المجموعة</Text>
                  </LinearGradient>
                </Pressable>
              ) : isJoined ? (
                <View style={[styles.joinedPill, { backgroundColor: colors.primary + "18" }]}>
                  <Ionicons name="checkmark-circle" size={14} color={colors.primary} />
                  <Text style={[styles.joinedPillText, { color: colors.primary }]}>مسجل</Text>
                </View>
              ) : (
                <Pressable
                  style={[styles.joinBtn, { backgroundColor: isFull ? colors.surfaceContainerHigh : "transparent", overflow: "hidden" }]}
                  onPress={() => !isFull && onJoin(item)}
                  disabled={isFull}
                >
                  {isFull ? (
                    <View style={styles.joinBtnGradient}>
                      <Text style={[styles.joinBtnText, { color: colors.mutedForeground }]}>مكتملة</Text>
                    </View>
                  ) : (
                    <LinearGradient
                      colors={[colors.primary, colors.primaryContainer]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.joinBtnGradient}
                    >
                      <Text style={[styles.joinBtnText, { color: "#fff" }]}>انضم</Text>
                    </LinearGradient>
                  )}
                </Pressable>
              )}
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}


export default function ExploreScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { matches: localMatches, joinMatch, refreshMatches, user } = useApp();
  const [search, setSearch] = useState("");
  const [sportFilter, setSportFilter] = useState<Sport>("all");
  const { setActiveSport } = useActiveSport();

  useEffect(() => {
    setActiveSport(sportFilter === "all" ? null : sportFilter);
  }, [sportFilter, setActiveSport]);

  const [visibilityFilter, setVisibilityFilter] = useState<VisibilityFilter>("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [openOnly, setOpenOnly] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<MatchFilters>({
    skillLevel: null,
    timeOfDay: null,
    hasSpots: false,
  });
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [focused, setFocused] = useState(false);
  const [toast, setToast] = useState({ visible: false, message: "", ok: true });
  const [apiMatches, setApiMatches] = useState<ApiMatch[] | null>(null);
  const [apiLoading, setApiLoading] = useState(true);
  const [pickerMatch, setPickerMatch] = useState<Match | null>(null);
  const [joiningLoading, setJoiningLoading] = useState(false);
  const [apiError, setApiError] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [refreshing, setRefreshing] = useState(false);
  const [selectedMapMatch, setSelectedMapMatch] = useState<ApiMatch | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 84 : insets.bottom + 60;

  const hasActiveFilters =
    sportFilter !== "all" ||
    visibilityFilter !== "all" ||
    dateFilter !== "all" ||
    openOnly ||
    search.trim().length > 0 ||
    advancedFilters.skillLevel !== null ||
    advancedFilters.timeOfDay !== null ||
    advancedFilters.hasSpots;

  const advancedFilterCount = [
    advancedFilters.skillLevel !== null,
    advancedFilters.timeOfDay !== null,
    advancedFilters.hasSpots,
  ].filter(Boolean).length;

  const fetchMatches = useCallback(async () => {
    try {
      setApiLoading(true);
      setApiError(false);
      const params: {
        sport?: string;
        date?: string;
        openOnly?: boolean;
        skill_level?: string;
        time_of_day?: string;
        has_spots?: boolean;
      } = {};
      if (sportFilter !== "all") params.sport = sportFilter;
      if (dateFilter !== "all") params.date = dateFilter;
      if (openOnly) params.openOnly = true;
      if (advancedFilters.skillLevel) params.skill_level = advancedFilters.skillLevel;
      if (advancedFilters.timeOfDay) params.time_of_day = advancedFilters.timeOfDay;
      if (advancedFilters.hasSpots) params.has_spots = true;
      const { matches } = await api.listMatches(params);
      setApiMatches(matches);
    } catch {
      setApiError(true);
      setApiMatches(null);
    } finally {
      setApiLoading(false);
    }
  }, [sportFilter, dateFilter, openOnly, advancedFilters]);

  useEffect(() => {
    fetchMatches();
  }, [fetchMatches]);

  useFocusEffect(
    useCallback(() => {
      fetchMatches();
    }, [fetchMatches])
  );

  function isPrivateMatch(m: ApiMatch): boolean {
    return !m.isPublic || !!m.invitedGroupId;
  }

  const allDisplayMatches: ApiMatch[] = useMemo(() => {
    const isUsingLocal = !apiMatches;
    const base: ApiMatch[] = apiMatches
      ? apiMatches
      : localMatches.map((m) => ({
          id: m.id,
          title: m.title,
          sport: m.sport,
          date: m.date.toISOString(),
          time: m.time,
          venue: m.venue,
          location: m.location,
          maxPlayers: m.maxPlayers,
          cost: m.cost,
          isPublic: m.isPublic,
          organizerId: m.organizerId,
          organizerName: m.organizerName,
          organizerReliability: m.organizerReliability,
          playerCount: m.playerCount ?? m.players.length,
          status: m.status,
          sessionType: m.sessionType,
          description: m.description,
          joinedByCurrentUser: m.joinedByCurrentUser,
          invitedGroupId: m.invitedGroupId,
        }));

    let filtered = base
      .filter((m) => m.status !== "completed")
      .filter((m) => {
        if (visibilityFilter === "public") return m.isPublic && !m.invitedGroupId;
        if (visibilityFilter === "private") return isPrivateMatch(m);
        return true;
      })
      .filter((m) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return m.title.toLowerCase().includes(q) || m.venue.toLowerCase().includes(q);
      });

    if (isUsingLocal) {
      if (sportFilter !== "all") {
        filtered = filtered.filter((m) => m.sport === sportFilter);
      }
      if (dateFilter !== "all") {
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const todayEnd = new Date(todayStart.getTime() + 86400000);
        const tomorrowEnd = new Date(todayStart.getTime() + 2 * 86400000);
        const weekEnd = new Date(todayStart.getTime() + 7 * 86400000);
        filtered = filtered.filter((m) => {
          const md = new Date(m.date);
          if (dateFilter === "today") return md >= todayStart && md < todayEnd;
          if (dateFilter === "tomorrow") return md >= todayEnd && md < tomorrowEnd;
          if (dateFilter === "thisWeek") return md >= todayStart && md < weekEnd;
          return true;
        });
      }
      if (openOnly) {
        filtered = filtered.filter((m) => (m.playerCount ?? 0) < m.maxPlayers);
      }
    }

    return filtered.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [apiMatches, localMatches, visibilityFilter, search, sportFilter, dateFilter, openOnly]);

  function clearAllFilters() {
    setSportFilter("all");
    setVisibilityFilter("all");
    setDateFilter("all");
    setOpenOnly(false);
    setSearch("");
    setAdvancedFilters({ skillLevel: null, timeOfDay: null, hasSpots: false });
  }

  function showToast(message: string, ok = true) {
    setToast({ visible: true, message, ok });
    setTimeout(() => setToast((t) => ({ ...t, visible: false })), 2500);
  }

  async function handleJoin(match: { id: string; title: string; isPublic?: boolean; sport: SportType }) {
    if (match.isPublic) {
      const full = localMatches.find((m) => m.id === match.id);
      if (full) {
        setPickerMatch(full);
      } else {
        const apiMatch = apiMatches?.find((m) => m.id === match.id);
        const synth: Match = {
          id: match.id,
          title: match.title,
          sport: match.sport,
          isPublic: true,
          date: apiMatch ? new Date(apiMatch.date) : new Date(),
          time: apiMatch?.time ?? "",
          venue: apiMatch?.venue ?? "",
          location: apiMatch?.location ?? "",
          maxPlayers: apiMatch?.maxPlayers ?? 0,
          cost: apiMatch?.cost ?? 0,
          organizerId: apiMatch?.organizerId ?? "",
          organizerName: apiMatch?.organizerName ?? "",
          organizerReliability: apiMatch?.organizerReliability ?? null,
          status: (apiMatch?.status as "upcoming" | "today" | "completed") ?? "upcoming",
          sessionType: (apiMatch?.sessionType as "match" | "training") ?? "match",
          matchFormat: apiMatch?.matchFormat as "single" | "double" | null ?? null,
          description: apiMatch?.description,
          players: [],
          joinedByCurrentUser: false,
          invitedGroupId: apiMatch?.invitedGroupId,
        };
        setPickerMatch(synth);
      }
      return;
    }
    const result = await joinMatch(match.id);
    if (result.success) {
      showToast(`تم تسجيلك في ${match.title} ✓`);
      fetchMatches();
      refreshMatches();
    } else if (result.conflict) {
      showToast(`تعارض في المواعيد مع: ${result.conflict.title}`, false);
    } else if (result.error) {
      showToast(result.error, false);
    }
  }

  function handleMatchPress(item: ApiMatch) {
    const isPrivate = isPrivateMatch(item);
    if (isPrivate && item.invitedGroupId) {
      router.push({ pathname: "/group-detail", params: { id: item.invitedGroupId } });
    } else {
      router.push({ pathname: "/match-details", params: { id: item.id } });
    }
  }

  async function onRefresh() {
    setRefreshing(true);
    await fetchMatches();
    setRefreshing(false);
  }

  return (
    <View style={[styles.container, { backgroundColor: "transparent" }]}>
      <GlassScreenHeader style={{ paddingTop: topPad + 12, paddingHorizontal: 20, gap: 10, paddingBottom: 8 }}>
        <View style={styles.headerTitleRow}>
          <View style={styles.headerActions}>
            <Pressable
              style={[
                styles.viewToggle,
                neu.raisedSm,
                { backgroundColor: viewMode === "map" ? colors.primary : colors.surfaceContainerLow },
              ]}
              onPress={() => setViewMode(viewMode === "list" ? "map" : "list")}
            >
              <Ionicons
                name={viewMode === "list" ? "map-outline" : "list-outline"}
                size={20}
                color={viewMode === "map" ? "#fff" : colors.primary}
              />
            </Pressable>
            <Pressable
              style={[
                styles.filterBtn,
                neu.raisedSm,
                {
                  backgroundColor: advancedFilterCount > 0 ? colors.primaryContainer : colors.surfaceContainerLow,
                },
              ]}
              onPress={() => setShowFilterSheet(true)}
            >
              <Ionicons
                name="options-outline"
                size={18}
                color={advancedFilterCount > 0 ? colors.primary : colors.onSurfaceVariant}
              />
              {advancedFilterCount > 0 && (
                <View style={[styles.filterBadge, { backgroundColor: colors.primary }]}>
                  <Text style={styles.filterBadgeText}>{advancedFilterCount}</Text>
                </View>
              )}
            </Pressable>
          </View>

          <Text style={[styles.title, { color: colors.onSurface }]}>استكشاف</Text>
          <Pressable
            style={[
              styles.viewToggle,
              { opacity: 0, pointerEvents: "none" },
            ]}
            onPress={() => setViewMode(viewMode === "list" ? "map" : "list")}
          >
            <Ionicons
              name={viewMode === "list" ? "map-outline" : "list-outline"}
              size={20}
              color={viewMode === "map" ? "#fff" : colors.primary}
            />
          </Pressable>
        </View>

        <GlassInput
          value={search}
          onChangeText={setSearch}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="ابحث عن مباراة أو ملعب..."
          sport={sportFilter === "all" ? "football" : sportFilter}
        />

        <ActiveFilterChips
          filters={advancedFilters}
          onRemoveSkillLevel={() => setAdvancedFilters((f) => ({ ...f, skillLevel: null }))}
          onRemoveTimeOfDay={() => setAdvancedFilters((f) => ({ ...f, timeOfDay: null }))}
          onRemoveHasSpots={() => setAdvancedFilters((f) => ({ ...f, hasSpots: false }))}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterBar}>
          {SPORT_FILTERS.map((f) => (
            <Pressable
              key={f.key}
              style={[
                styles.filterChip,
                sportFilter === f.key
                  ? { backgroundColor: colors.primary }
                  : [neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }],
              ]}
              onPress={() => setSportFilter(f.key)}
            >
              <Text style={styles.filterEmoji}>{f.emoji}</Text>
              <Text style={[styles.filterText, { color: sportFilter === f.key ? "#fff" : colors.onSurfaceVariant }]}>
                {f.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterBar}>
          {DATE_FILTERS.map((f) => (
            <Pressable
              key={`date-${f.key}`}
              style={[
                styles.filterChip,
                dateFilter === f.key
                  ? { backgroundColor: colors.secondary }
                  : [neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }],
              ]}
              onPress={() => setDateFilter(f.key)}
            >
              <Ionicons
                name={f.icon}
                size={14}
                color={dateFilter === f.key ? "#fff" : colors.onSurfaceVariant}
              />
              <Text style={[styles.filterText, { color: dateFilter === f.key ? "#fff" : colors.onSurfaceVariant }]}>
                {f.label}
              </Text>
            </Pressable>
          ))}

          <View style={styles.filterDivider} />

          <Pressable
            style={[
              styles.filterChip,
              openOnly
                ? { backgroundColor: colors.success }
                : [neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }],
            ]}
            onPress={() => setOpenOnly((v) => !v)}
          >
            <Ionicons
              name={openOnly ? "checkmark-circle" : "ellipse-outline"}
              size={14}
              color={openOnly ? "#fff" : colors.onSurfaceVariant}
            />
            <Text style={[styles.filterText, { color: openOnly ? "#fff" : colors.onSurfaceVariant }]}>
              مفتوحة فقط
            </Text>
          </Pressable>

          <View style={styles.filterDivider} />

          {VISIBILITY_FILTERS.map((f) => (
            <Pressable
              key={`vis-${f.key}`}
              style={[
                styles.filterChip,
                visibilityFilter === f.key
                  ? { backgroundColor: colors.secondary }
                  : [neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }],
              ]}
              onPress={() => setVisibilityFilter(f.key)}
            >
              <Text style={[styles.filterText, { color: visibilityFilter === f.key ? "#fff" : colors.onSurfaceVariant }]}>
                {f.label}
              </Text>
            </Pressable>
          ))}

          {hasActiveFilters && (
            <>
              <View style={styles.filterDivider} />
              <Pressable
                style={[styles.clearFilterBtn, { backgroundColor: colors.destructive + "18" }]}
                onPress={clearAllFilters}
              >
                <Ionicons name="close-circle-outline" size={14} color={colors.destructive} />
                <Text style={[styles.clearFilterBtnText, { color: colors.destructive }]}>مسح الكل</Text>
              </Pressable>
            </>
          )}
        </ScrollView>

        {!apiLoading && (
          <View style={styles.resultCountRow}>
            <Text style={[styles.resultCount, { color: colors.onSurfaceVariant }]}>
              {toArabicNumeral(allDisplayMatches.length)}{" "}
              {allDisplayMatches.length === 1 ? "مباراة متاحة" : "مباريات متاحة"}
            </Text>
            {apiError && (
              <Pressable onPress={fetchMatches} style={styles.retryBtn}>
                <Ionicons name="refresh-outline" size={14} color={colors.warning} />
                <Text style={[styles.retryText, { color: colors.warning }]}>إعادة المحاولة</Text>
              </Pressable>
            )}
          </View>
        )}
      </GlassScreenHeader>

      {viewMode === "map" ? (
        <MatchMapView
          matches={allDisplayMatches}
          onMatchPress={handleMatchPress}
          selectedMatch={selectedMapMatch}
          onPinPress={(item) => setSelectedMapMatch(item)}
          onCloseCard={() => setSelectedMapMatch(null)}
          onJoinFromCard={(item) => {
            setSelectedMapMatch(null);
            handleJoin(item);
          }}
        />
      ) : (
        <FlatList
          data={apiLoading ? [] : allDisplayMatches}
          keyExtractor={(m) => m.id}
          contentContainerStyle={[styles.list, { paddingBottom: botPad }]}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={true}
          windowSize={7}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
          ListHeaderComponent={
            apiLoading ? (
              <View>
                {[1, 2, 3].map((k) => (
                  <SkeletonCard key={k} colors={colors} />
                ))}
              </View>
            ) : apiError ? (
              <View style={[styles.offlineBanner, { backgroundColor: colors.warning + "20" }]}>
                <Ionicons name="cloud-offline-outline" size={16} color={colors.warning} />
                <Text style={[styles.offlineBannerText, { color: colors.warning }]}>
                  تعذّر الاتصال بالخادم — عرض البيانات المحلية.
                </Text>
              </View>
            ) : null
          }
          ListEmptyComponent={
            apiLoading ? null : (
              <View style={styles.empty}>
                <View style={[styles.emptyIcon, neu.raised, { backgroundColor: colors.surfaceContainerLow }]}>
                  <Ionicons
                    name={hasActiveFilters ? "filter-outline" : "football-outline"}
                    size={40}
                    color={hasActiveFilters ? colors.primary : colors.mutedForeground}
                  />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>
                  {hasActiveFilters ? "لا توجد نتائج لهذه الفلاتر" : "لا توجد مباريات قادمة"}
                </Text>
                <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
                  {hasActiveFilters
                    ? "جرّب تغيير الفلاتر أو مسحها للعثور على مباريات"
                    : "كن أول من ينشئ مباراة اليوم!"}
                </Text>
                {hasActiveFilters ? (
                  <Pressable style={[styles.emptyBtn, neu.raised, { backgroundColor: colors.surfaceContainerLow }]} onPress={clearAllFilters}>
                    <Ionicons name="refresh-outline" size={16} color={colors.primary} />
                    <Text style={[styles.emptyBtnText, { color: colors.primary }]}>مسح الفلاتر</Text>
                  </Pressable>
                ) : (
                  <Pressable
                    style={[styles.emptyCreateBtn, { overflow: "hidden" }]}
                    onPress={() => router.push("/create-match")}
                  >
                    <LinearGradient
                      colors={[colors.primary, colors.primaryContainer]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.emptyCreateBtnGradient}
                    >
                      <Ionicons name="add-circle-outline" size={18} color="#fff" />
                      <Text style={styles.emptyCreateBtnText}>أنشئ مباراة</Text>
                    </LinearGradient>
                  </Pressable>
                )}
              </View>
            )
          }
          renderItem={({ item, index }) => (
            <AnimatedMatchCard
              item={item}
              index={index}
              colors={colors}
              onPress={handleMatchPress}
              onJoin={handleJoin}
              searchQuery={search}
            />
          )}
        />
      )}

      {toast.visible && (
        <View
          style={[styles.toast, { backgroundColor: toast.ok ? colors.success : colors.destructive }]}
          pointerEvents="none"
        >
          <Text style={styles.toastText}>{toast.message}</Text>
        </View>
      )}

      <Pressable
        style={[styles.fab, { backgroundColor: colors.primary, bottom: botPad + 16 }]}
        onPress={() => router.push("/create-match")}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </Pressable>

      {pickerMatch && (
        <PositionPickerModal
          visible={!!pickerMatch}
          sport={pickerMatch.sport}
          sportAccentColor={sportColor(pickerMatch.sport, colors)}
          initialPosition={user?.sportProfiles?.[pickerMatch.sport]?.position ?? null}
          loading={joiningLoading}
          onClose={() => setPickerMatch(null)}
          onConfirm={async (position) => {
            const match = pickerMatch;
            setPickerMatch(null);
            setJoiningLoading(true);
            const result = await joinMatch(match.id, position);
            setJoiningLoading(false);
            if (result.success) {
              showToast(`تم تسجيلك في ${match.title} ✓`);
              fetchMatches();
              refreshMatches();
            } else if (result.alreadyJoined) {
              showToast("أنت مسجل بالفعل في هذه المباراة", false);
            } else if (result.isFull) {
              showToast("المباراة مكتملة، لا توجد أماكن متاحة", false);
            } else if (result.conflict) {
              showToast(`تعارض في المواعيد مع: ${result.conflict.title}`, false);
            } else if (result.error) {
              showToast(result.error, false);
            }
          }}
        />
      )}

      <FilterBottomSheet
        visible={showFilterSheet}
        filters={advancedFilters}
        onChange={setAdvancedFilters}
        onClose={() => setShowFilterSheet(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, gap: 10, paddingBottom: 8 },
  headerTitleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 26, fontFamily: "Cairo_700Bold", textAlign: "right", lineHeight: 36 },
  viewToggle: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  filterBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  filterBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  filterBadgeText: {
    fontSize: 10,
    fontFamily: "Cairo_700Bold",
    color: "#fff",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 4,
    gap: 8,
  },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 15 },
  searchIcon: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  filterBar: { gap: 8, paddingRight: 4 },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 24,
  },
  filterEmoji: { fontSize: 14 },
  filterText: { fontSize: 13, fontFamily: "Cairo_600SemiBold" },
  filterDivider: {
    width: 1,
    height: 24,
    backgroundColor: "rgba(0,0,0,0.08)",
    alignSelf: "center",
    marginHorizontal: 2,
  },
  clearFilterBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 24,
  },
  clearFilterBtnText: { fontSize: 13, fontFamily: "Cairo_700Bold" },
  resultCountRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  resultCount: { fontSize: 13, fontFamily: "Cairo_400Regular" },
  retryBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  retryText: { fontSize: 12, fontFamily: "Cairo_600SemiBold" },
  list: { paddingHorizontal: 16, paddingTop: 4 },
  empty: { alignItems: "center", gap: 16, paddingTop: 60, paddingHorizontal: 20 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 17, fontFamily: "Cairo_700Bold", textAlign: "center" },
  emptySubtitle: { fontSize: 14, fontFamily: "Cairo_400Regular", lineHeight: 24, textAlign: "center" },
  emptyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 24,
  },
  emptyBtnText: { fontSize: 14, fontFamily: "Cairo_700Bold" },
  emptyCreateBtn: { borderRadius: 24, overflow: "hidden" },
  emptyCreateBtnGradient: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  emptyCreateBtnText: { fontSize: 15, fontFamily: "Cairo_700Bold", color: "#fff" },
  matchCard: { borderRadius: 24, padding: 14, gap: 10, marginBottom: 14 },
  matchCardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  badgeRow: { flexDirection: "row", gap: 6, alignItems: "center" },
  sportBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 24,
  },
  sportDot: { width: 6, height: 6, borderRadius: 3 },
  sportBadgeText: { fontSize: 12, fontFamily: "Cairo_700Bold" },
  fullBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 24,
  },
  fullBadgeText: { fontSize: 11, fontFamily: "Cairo_700Bold" },
  sessionTypeBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 24 },
  sessionTypeBadgeText: { fontSize: 11, fontFamily: "Cairo_600SemiBold" },
  publicBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 24,
  },
  publicBadgeText: { fontSize: 11, fontFamily: "Cairo_600SemiBold" },
  matchCardTitle: { fontSize: 17, fontFamily: "Cairo_700Bold", textAlign: "right", lineHeight: 26 },
  matchInfoRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    justifyContent: "flex-end",
    borderRadius: 14,
    padding: 10,
    flexWrap: "wrap",
  },
  infoItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  matchInfoText: { fontSize: 12, fontFamily: "Cairo_400Regular" },
  playerBarContainer: { flexDirection: "row", alignItems: "center", gap: 8 },
  playerBarBg: { flex: 1, height: 5, borderRadius: 6, overflow: "hidden" },
  playerBarFill: { height: 5, borderRadius: 6 },
  playerBarText: { fontSize: 11, fontFamily: "Cairo_600SemiBold", minWidth: 65, textAlign: "right" },
  matchCardBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  matchCardBottomRight: { alignItems: "flex-end", gap: 4 },
  costContainer: { gap: 1 },
  costLabel: { fontSize: 11, fontFamily: "Cairo_400Regular" },
  costValue: { fontSize: 18, fontFamily: "Cairo_700Bold", lineHeight: 26 },
  costUnit: { fontSize: 12, fontFamily: "Cairo_400Regular" },
  organizerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    justifyContent: "flex-end",
  },
  organizerName: {
    fontSize: 11,
    fontFamily: "Cairo_400Regular",
    maxWidth: 100,
  },
  spotsAndAction: { flexDirection: "row", alignItems: "center", gap: 8 },
  spotsPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 24 },
  spotsText: { fontSize: 12, fontFamily: "Cairo_700Bold" },
  joinBtn: { borderRadius: 24, overflow: "hidden" },
  joinBtnGradient: { paddingHorizontal: 18, paddingVertical: 9, alignItems: "center" },
  joinBtnText: { fontSize: 13, fontFamily: "Cairo_700Bold" },
  joinedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 24,
  },
  joinedPillText: { fontSize: 13, fontFamily: "Cairo_700Bold" },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 16,
    marginBottom: 8,
  },
  offlineBannerText: { fontSize: 13, fontFamily: "Cairo_400Regular", flex: 1, textAlign: "right", lineHeight: 20 },
  toast: {
    position: "absolute",
    bottom: 100,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
  },
  toastText: { color: "#fff", fontFamily: "Cairo_700Bold", fontSize: 14 },
  fab: {
    position: "absolute",
    end: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});
