import { useApp, Match, SportType, sportColor, sportLabel, formatDate } from "@/context/AppContext";
import { PositionPickerModal } from "@/components/PositionPickerModal";
import { FilterBottomSheet, MatchFilters } from "@/components/FilterBottomSheet";
import { ActiveFilterChips } from "@/components/ActiveFilterChips";
import { HighlightText } from "@/components/HighlightText";
import { useActiveSport } from "@/context/SportFilterContext";
import { useColors } from "@/hooks/useColors";
import { neu } from "@/constants/neu";
import { getSportTheme } from "@/constants/sportTheme";
import { SurfaceCard } from "@/components/SurfaceCard";
import { LiquidProgressBar } from "@/components/glass/LiquidProgressBar";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import {
  Alert,
  Animated,
  FlatList,
  Modal,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type SportFilter = "all" | SportType;
type SortKey = "date" | "cost" | "spots";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "صباح الخير";
  if (hour < 17) return "مساء الخير";
  return "مساء النور";
}

const SPORT_FILTERS: { key: SportFilter; label: string }[] = [
  { key: "all", label: "الكل" },
  { key: "football", label: "كرة القدم" },
  { key: "padel", label: "بادل" },
  { key: "tennis", label: "تنس" },
];

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "date", label: "الأقرب تاريخاً" },
  { key: "cost", label: "الأقل تكلفة" },
  { key: "spots", label: "الأكثر أماكناً" },
];

type ToastType = { visible: boolean; message: string; type: "success" | "error" };

function SkeletonCard() {
  const colors = useColors();
  const shimmer = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(shimmer, { toValue: 0, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }, [shimmer]);

  const opacity = shimmer.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });

  return (
    <Animated.View
      style={[
        styles.skeletonCard,
        neu.raisedSm,
        { backgroundColor: colors.surfaceContainerLow, opacity },
      ]}
    >
      <View style={styles.skeletonTop}>
        <View style={[styles.skeletonBadge, { backgroundColor: colors.surfaceContainerHigh }]} />
        <View style={[styles.skeletonBadgeSm, { backgroundColor: colors.surfaceContainerHigh }]} />
      </View>
      <View style={[styles.skeletonTitle, { backgroundColor: colors.surfaceContainerHigh }]} />
      <View style={[styles.skeletonInfo, { backgroundColor: colors.surfaceContainerHigh }]}>
        <View style={[styles.skeletonRow, { backgroundColor: colors.muted }]} />
        <View style={[styles.skeletonRow, { backgroundColor: colors.muted, width: "70%" }]} />
        <View style={[styles.skeletonRow, { backgroundColor: colors.muted, width: "80%" }]} />
      </View>
      <View style={styles.skeletonBottom}>
        <View style={[styles.skeletonProgress, { backgroundColor: colors.surfaceContainerHigh }]}>
          <View style={[styles.skeletonProgressFill, { backgroundColor: colors.muted }]} />
        </View>
        <View style={[styles.skeletonBtn, { backgroundColor: colors.surfaceContainerHigh }]} />
      </View>
    </Animated.View>
  );
}

function EmptyStateGeneral({ onCreateMatch }: { onCreateMatch: () => void }) {
  const colors = useColors();

  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIconWrap, neu.raised, { backgroundColor: colors.surfaceContainerLow }]}>
        <Ionicons name="football-outline" size={48} color={colors.primary} />
      </View>
      <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>لا توجد مباريات بعد</Text>
      <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
        ابدأ بإنشاء مباراة جديدة وادعُ أصدقاءك{"\n"}أو تصفّح المباريات المتاحة في الاستكشاف
      </Text>
      <Pressable
        style={[styles.emptyCreateBtn, { overflow: "hidden" }]}
        onPress={onCreateMatch}
      >
        <LinearGradient
          colors={[colors.primary, colors.primaryContainer]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.emptyCreateBtnGradient}
        >
          <Ionicons name="add-circle-outline" size={20} color="#fff" />
          <Text style={styles.emptyCreateBtnText}>أنشئ مباراة جديدة</Text>
        </LinearGradient>
      </Pressable>
      <Pressable
        style={[styles.emptyExploreBtn, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}
        onPress={() => router.push("/(tabs)/explore")}
      >
        <Text style={[styles.emptyExploreBtnText, { color: colors.primary }]}>تصفّح المباريات</Text>
        <Ionicons name="compass-outline" size={18} color={colors.primary} />
      </Pressable>
    </View>
  );
}

function SectionEmptyState({ type }: { type: "my" | "suggested" }) {
  const colors = useColors();
  const isMy = type === "my";

  return (
    <View style={styles.sectionEmpty}>
      <Ionicons
        name={isMy ? "calendar-outline" : "sparkles-outline"}
        size={28}
        color={colors.mutedForeground}
      />
      <Text style={[styles.sectionEmptyText, { color: colors.mutedForeground }]}>
        {isMy ? "لم تنضم لأي مباراة بعد" : "لا توجد مباريات مقترحة حالياً"}
      </Text>
    </View>
  );
}

function SectionHeader({ title, count, icon }: { title: string; count: number; icon: React.ComponentProps<typeof Ionicons>["name"] }) {
  const colors = useColors();
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionHeaderRight}>
        <Ionicons name={icon} size={18} color={colors.primary} />
        <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>{title}</Text>
      </View>
      <View style={[styles.sectionCountBadge, { backgroundColor: colors.primaryContainer }]}>
        <Text style={[styles.sectionCountText, { color: colors.primary }]}>{count}</Text>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { matches, user, joinMatch, leaveMatch, unreadCount, groups, matchesLoading, matchesError, refreshMatches } = useApp();

  const [filter, setFilter] = useState<SportFilter>("all");
  const { setActiveSport } = useActiveSport();

  useEffect(() => {
    setActiveSport(filter === "all" ? null : filter);
  }, [filter, setActiveSport]);

  const [searchQuery, setSearchQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("date");
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<MatchFilters>({
    skillLevel: null,
    timeOfDay: null,
    hasSpots: false,
  });
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<ToastType>({ visible: false, message: "", type: "success" });
  const [pickerMatch, setPickerMatch] = useState<Match | null>(null);
  const [joiningLoading, setJoiningLoading] = useState(false);

  const scrollY = useRef(new Animated.Value(0)).current;
  const fabVisible = useRef(new Animated.Value(1)).current;
  const lastScrollY = useRef(0);
  const animatedScrollHandler = useRef(
    Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: false })
  ).current;

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 84 : insets.bottom + 60;

  const myGroupIds = useMemo(
    () => new Set(groups.filter((g) => g.isJoined).map((g) => g.id)),
    [groups]
  );

  const sportMatchCounts = useMemo(() => {
    const base = matches.filter(
      (m) =>
        m.status !== "completed" &&
        (m.isPublic || m.joinedByCurrentUser || (m.invitedGroupId && myGroupIds.has(m.invitedGroupId)))
    );
    return {
      all: base.length,
      football: base.filter((m) => m.sport === "football").length,
      padel: base.filter((m) => m.sport === "padel").length,
      tennis: base.filter((m) => m.sport === "tennis").length,
    } as Record<SportFilter, number>;
  }, [matches, myGroupIds]);

  const sortFn = useCallback((a: Match, b: Match) => {
    if (sort === "date") return new Date(a.date).getTime() - new Date(b.date).getTime();
    if (sort === "cost") return a.cost - b.cost;
    if (sort === "spots") {
      const spotsA = a.maxPlayers - (a.playerCount ?? a.players.length);
      const spotsB = b.maxPlayers - (b.playerCount ?? b.players.length);
      return spotsB - spotsA;
    }
    return 0;
  }, [sort]);

  const filterFn = useCallback((m: Match) => {
    if (m.status === "completed") return false;
    const visible = m.isPublic || m.joinedByCurrentUser || (m.invitedGroupId && myGroupIds.has(m.invitedGroupId));
    if (!visible) return false;
    if (filter !== "all" && m.sport !== filter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (q && !m.title.toLowerCase().includes(q) && !m.venue.toLowerCase().includes(q)) return false;
    if (advancedFilters.hasSpots) {
      const spots = m.maxPlayers - (m.playerCount ?? m.players.length);
      if (spots <= 0) return false;
    }
    if (advancedFilters.timeOfDay) {
      const [hourStr] = m.time.split(":");
      const hour = parseInt(hourStr ?? "0", 10);
      if (advancedFilters.timeOfDay === "morning" && !(hour >= 5 && hour < 12)) return false;
      if (advancedFilters.timeOfDay === "afternoon" && !(hour >= 12 && hour < 17)) return false;
      if (advancedFilters.timeOfDay === "evening" && !(hour >= 17 && hour < 24)) return false;
    }
    if (advancedFilters.skillLevel) {
      if (!m.skillLevel || m.skillLevel !== advancedFilters.skillLevel) return false;
    }
    return true;
  }, [filter, searchQuery, myGroupIds, advancedFilters]);

  const myMatches = useMemo(() => {
    return matches
      .filter((m) => m.joinedByCurrentUser && filterFn(m))
      .sort(sortFn);
  }, [matches, filterFn, sortFn]);

  const suggestedMatches = useMemo(() => {
    return matches
      .filter((m) => !m.joinedByCurrentUser && filterFn(m))
      .sort(sortFn);
  }, [matches, filterFn, sortFn]);

  const headerOpacity = scrollY.interpolate({ inputRange: [0, 60], outputRange: [0, 1], extrapolate: "clamp" });

  function showToast(message: string, type: "success" | "error" = "success") {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast((t) => ({ ...t, visible: false })), 2500);
  }

  useFocusEffect(
    useCallback(() => {
      refreshMatches();
    }, [refreshMatches])
  );

  async function onRefresh() {
    setRefreshing(true);
    await refreshMatches();
    setRefreshing(false);
  }

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = event.nativeEvent.contentOffset.y;
      const diff = y - lastScrollY.current;
      lastScrollY.current = y;

      if (diff > 8) {
        Animated.spring(fabVisible, { toValue: 0, useNativeDriver: true, tension: 80, friction: 10 }).start();
      } else if (diff < -8) {
        Animated.spring(fabVisible, { toValue: 1, useNativeDriver: true, tension: 80, friction: 10 }).start();
      }

      animatedScrollHandler(event);
    },
    [fabVisible, animatedScrollHandler]
  );

  const currentSortLabel = SORT_OPTIONS.find((s) => s.key === sort)?.label ?? "";

  function handleJoinAction(item: Match) {
    if (item.isPublic) {
      setPickerMatch(item);
      return;
    }
    joinMatch(item.id).then((result) => {
      if (result.success) {
        showToast(`تم تسجيلك في ${item.title} ✓`);
      } else if (result.conflict) {
        showToast(`تعارض في المواعيد مع: ${result.conflict.title}`, "error");
      } else if (result.error) {
        showToast(result.error, "error");
      }
    });
  }

  function handleLeaveAction(item: Match) {
    Alert.alert(
      "إلغاء التسجيل",
      `هل تريد إلغاء تسجيلك في "${item.title}"؟`,
      [
        { text: "لا", style: "cancel" },
        {
          text: "نعم، إلغاء",
          style: "destructive",
          onPress: async () => {
            await leaveMatch(item.id);
          },
        },
      ]
    );
  }

  const allEmpty = myMatches.length === 0 && suggestedMatches.length === 0 && !matchesLoading;

  type ListItem =
    | { type: "header"; key: string }
    | { type: "filters"; key: string }
    | { type: "section-header"; key: string; title: string; count: number; icon: React.ComponentProps<typeof Ionicons>["name"] }
    | { type: "match"; key: string; match: Match; section: "my" | "suggested" }
    | { type: "section-empty"; key: string; section: "my" | "suggested" }
    | { type: "empty-general"; key: string }
    | { type: "skeleton"; key: string };

  const listData = useMemo((): ListItem[] => {
    const items: ListItem[] = [];

    items.push({ type: "header", key: "header" });
    items.push({ type: "filters", key: "filters" });

    if (matchesLoading && myMatches.length === 0 && suggestedMatches.length === 0) {
      items.push({ type: "skeleton", key: "sk-1" });
      items.push({ type: "skeleton", key: "sk-2" });
      items.push({ type: "skeleton", key: "sk-3" });
      return items;
    }

    if (allEmpty) {
      items.push({ type: "empty-general", key: "empty" });
      return items;
    }

    items.push({ type: "section-header", key: "my-header", title: "مبارياتي القادمة", count: myMatches.length, icon: "person-outline" });
    if (myMatches.length === 0) {
      items.push({ type: "section-empty", key: "my-empty", section: "my" });
    } else {
      myMatches.forEach((m) => items.push({ type: "match", key: `my-${m.id}`, match: m, section: "my" }));
    }

    items.push({ type: "section-header", key: "sug-header", title: "مباريات مقترحة", count: suggestedMatches.length, icon: "sparkles-outline" });
    if (suggestedMatches.length === 0) {
      items.push({ type: "section-empty", key: "sug-empty", section: "suggested" });
    } else {
      suggestedMatches.forEach((m) => items.push({ type: "match", key: `sug-${m.id}`, match: m, section: "suggested" }));
    }

    return items;
  }, [matchesLoading, allEmpty, myMatches, suggestedMatches]);

  return (
    <View style={[styles.container, { backgroundColor: "transparent" }]}>
      <Animated.View
        style={[
          styles.headerGlass,
          {
            paddingTop: topPad + 12,
            borderBottomLeftRadius: 20,
            borderBottomRightRadius: 20,
          },
          {
            backgroundColor: headerOpacity.interpolate({
              inputRange: [0, 1],
              outputRange: ["rgba(251,251,226,0)", "rgba(251,251,226,0.75)"],
            }),
          },
        ]}
        pointerEvents="box-none"
      >
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => router.push("/notifications")}
            style={[styles.iconBtn, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}
          >
            <Ionicons name="notifications-outline" size={20} color={colors.onSurface} />
            {unreadCount > 0 && (
              <View style={[styles.badge, { backgroundColor: colors.destructive }]}>
                <Text style={styles.badgeText}>{unreadCount > 9 ? "9+" : unreadCount}</Text>
              </View>
            )}
          </Pressable>

          <View style={styles.headerCenter}>
            <Text style={[styles.greetingText, { color: colors.mutedForeground }]}>
              {getGreeting()}
            </Text>
            <Text style={[styles.logoText, { color: colors.onSurface }]}>
              {user?.nickname ? user.nickname : "العب"}
            </Text>
          </View>

          <Pressable
            onPress={() => router.push("/(tabs)/profile")}
            style={[styles.avatarSmall, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}
          >
            <Ionicons name="person" size={18} color={colors.primary} />
          </Pressable>
        </View>
      </Animated.View>

      <FlatList
        data={listData}
        keyExtractor={(item) => item.key}
        contentContainerStyle={[styles.list, { paddingBottom: botPad, paddingTop: topPad + 60 }]}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        renderItem={({ item }) => {
          if (item.type === "header") {
            return matchesError ? (
              <Pressable
                style={[styles.offlineBanner, { backgroundColor: colors.warning + "20" }]}
                onPress={refreshMatches}
              >
                <Ionicons name="cloud-offline-outline" size={16} color={colors.warning} />
                <Text style={[styles.offlineBannerText, { color: colors.warning }]}>
                  تعذّر الاتصال بالخادم. اضغط للمحاولة مجدداً.
                </Text>
              </Pressable>
            ) : null;
          }

          if (item.type === "filters") {
            const advFilterCount = [
              advancedFilters.skillLevel !== null,
              advancedFilters.timeOfDay !== null,
              advancedFilters.hasSpots,
            ].filter(Boolean).length;

            return (
              <View>
                <View style={styles.searchRow}>
                  <View style={[styles.searchBar, neu.inset, { backgroundColor: colors.surfaceContainerLow, flex: 1 }]}>
                    <Ionicons name="search-outline" size={18} color={colors.mutedForeground} style={styles.searchIcon} />
                    <TextInput
                      style={[styles.searchInput, { color: colors.onSurface }]}
                      placeholder="ابحث عن مباراة أو ملعب..."
                      placeholderTextColor={colors.mutedForeground}
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      textAlign="right"
                      returnKeyType="search"
                    />
                    {searchQuery.length > 0 && (
                      <Pressable onPress={() => setSearchQuery("")} style={styles.clearBtn} hitSlop={8}>
                        <Ionicons name="close-circle" size={18} color={colors.mutedForeground} />
                      </Pressable>
                    )}
                  </View>
                  <Pressable
                    style={[
                      styles.homeFilterBtn,
                      neu.raisedSm,
                      {
                        backgroundColor: advFilterCount > 0 ? colors.primaryContainer : colors.surfaceContainerLow,
                      },
                    ]}
                    onPress={() => setShowFilterSheet(true)}
                  >
                    <Ionicons
                      name="options-outline"
                      size={18}
                      color={advFilterCount > 0 ? colors.primary : colors.onSurfaceVariant}
                    />
                    {advFilterCount > 0 && (
                      <View style={[styles.homeFilterBadge, { backgroundColor: colors.primary }]}>
                        <Text style={styles.homeFilterBadgeText}>{advFilterCount}</Text>
                      </View>
                    )}
                  </Pressable>
                </View>

                <ActiveFilterChips
                  filters={advancedFilters}
                  onRemoveSkillLevel={() => setAdvancedFilters((f) => ({ ...f, skillLevel: null }))}
                  onRemoveTimeOfDay={() => setAdvancedFilters((f) => ({ ...f, timeOfDay: null }))}
                  onRemoveHasSpots={() => setAdvancedFilters((f) => ({ ...f, hasSpots: false }))}
                />

                <View style={styles.controlsRow}>
                  <View style={styles.filterScroll}>
                    <FlatList
                      data={SPORT_FILTERS}
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      keyExtractor={(f) => f.key}
                      contentContainerStyle={styles.filterList}
                      renderItem={({ item: f }) => {
                        const count = sportMatchCounts[f.key] ?? 0;
                        const isActive = filter === f.key;
                        const sportChipColor =
                          f.key === "football"
                            ? colors.football
                            : f.key === "padel"
                            ? colors.padel
                            : f.key === "tennis"
                            ? colors.tennis
                            : colors.primary;
                        const sportChipBg =
                          f.key === "football"
                            ? colors.footballContainer
                            : f.key === "padel"
                            ? colors.padelContainer
                            : f.key === "tennis"
                            ? colors.tennisContainer
                            : colors.surfaceContainerHigh;
                        return (
                          <Pressable
                            style={[
                              styles.filterChip,
                              isActive
                                ? [neu.inset, { backgroundColor: sportChipBg }]
                                : [neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }],
                            ]}
                            onPress={() => setFilter(f.key)}
                          >
                            <Text
                              style={[
                                styles.filterText,
                                { color: isActive ? sportChipColor : colors.onSurfaceVariant },
                              ]}
                            >
                              {f.label}
                              <Text style={[styles.filterCount, { color: isActive ? sportChipColor : colors.mutedForeground }]}>
                                {` ${count}`}
                              </Text>
                            </Text>
                          </Pressable>
                        );
                      }}
                    />
                  </View>

                  <Pressable
                    style={[styles.sortBtn, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}
                    onPress={() => setShowSortDropdown((v) => !v)}
                  >
                    <Ionicons name="funnel-outline" size={14} color={colors.primary} />
                    <Text style={[styles.sortBtnText, { color: colors.primary }]} numberOfLines={1}>
                      {currentSortLabel}
                    </Text>
                    <Ionicons name={showSortDropdown ? "chevron-up" : "chevron-down"} size={13} color={colors.primary} />
                  </Pressable>
                </View>

                {showSortDropdown && (
                  <Modal
                    transparent
                    visible={showSortDropdown}
                    animationType="none"
                    onRequestClose={() => setShowSortDropdown(false)}
                  >
                    <Pressable
                      style={styles.sortBackdrop}
                      onPress={() => setShowSortDropdown(false)}
                    />
                    <View style={[styles.sortDropdown, neu.raised, { backgroundColor: colors.surfaceContainerLow }]}>
                      {SORT_OPTIONS.map((opt) => (
                        <Pressable
                          key={opt.key}
                          style={[
                            styles.sortOption,
                            sort === opt.key && { backgroundColor: colors.surfaceContainerHigh },
                          ]}
                          onPress={() => {
                            setSort(opt.key);
                            setShowSortDropdown(false);
                          }}
                        >
                          <Ionicons
                            name={sort === opt.key ? "checkmark-circle" : "ellipse-outline"}
                            size={16}
                            color={sort === opt.key ? colors.primary : colors.mutedForeground}
                          />
                          <Text style={[styles.sortOptionText, { color: sort === opt.key ? colors.primary : colors.onSurface }]}>
                            {opt.label}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </Modal>
                )}
              </View>
            );
          }

          if (item.type === "section-header") {
            return <SectionHeader title={item.title} count={item.count} icon={item.icon} />;
          }

          if (item.type === "section-empty") {
            return <SectionEmptyState type={item.section} />;
          }

          if (item.type === "empty-general") {
            return <EmptyStateGeneral onCreateMatch={() => router.push("/create-match")} />;
          }

          if (item.type === "skeleton") {
            return <SkeletonCard />;
          }

          if (item.type === "match") {
            return (
              <MatchCard
                match={item.match}
                onJoin={() => handleJoinAction(item.match)}
                onLeave={() => handleLeaveAction(item.match)}
                searchQuery={searchQuery}
              />
            );
          }

          return null;
        }}
      />

      {toast.visible && (
        <View
          style={[
            styles.toast,
            { backgroundColor: toast.type === "success" ? colors.success : colors.destructive },
          ]}
          pointerEvents="none"
        >
          <Text style={styles.toastText}>{toast.message}</Text>
        </View>
      )}

      <Animated.View
        style={[
          styles.fab,
          neu.raisedLg,
          {
            bottom: botPad + 16,
            opacity: fabVisible,
            transform: [{ scale: fabVisible.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }],
          },
        ]}
      >
        <Pressable onPress={() => router.push("/create-match")} style={styles.fabPressable}>
          <LinearGradient
            colors={[colors.primary, colors.primaryContainer]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.fabGradient}
          >
            <Ionicons name="add" size={28} color="#fff" />
          </LinearGradient>
        </Pressable>
      </Animated.View>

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
            } else if (result.alreadyJoined) {
              showToast("أنت مسجل بالفعل في هذه المباراة", "error");
            } else if (result.isFull) {
              showToast("المباراة مكتملة، لا توجد أماكن متاحة", "error");
            } else if (result.conflict) {
              showToast(`تعارض في المواعيد مع: ${result.conflict.title}`, "error");
            } else if (result.error) {
              showToast(result.error, "error");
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

function MatchCard({ match, onJoin, onLeave, searchQuery = "" }: { match: Match; onJoin: () => void; onLeave: () => void; searchQuery?: string }) {
  const colors = useColors();
  const sc = sportColor(match.sport, colors);
  const theme = getSportTheme(match.sport);
  const filled = match.playerCount ?? match.players.length;
  const total = match.maxPlayers;
  const remaining = total - filled;
  const pct = total > 0 ? filled / total : 0;
  const isFull = filled >= total;
  const isToday = match.status === "today";

  return (
    <SurfaceCard elevated style={styles.card}>
      <Pressable
        style={styles.cardPressable}
        onPress={() => router.push({ pathname: "/match-details", params: { id: match.id } })}
      >
        <LinearGradient
          colors={[theme.cardGradientStart, theme.cardGradientEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.cardGradientHeader}
        >
          <View style={styles.cardTop}>
            <View style={styles.cardMeta}>
              <View style={styles.metaLeft}>
                {isFull && (
                  <View style={[styles.fullBadge, { backgroundColor: colors.destructive + "22" }]}>
                    <Ionicons name="alert-circle" size={12} color={colors.destructive} />
                    <Text style={[styles.fullBadgeText, { color: colors.destructive }]}>ممتلئة</Text>
                  </View>
                )}
                {!match.isPublic ? (
                  <View style={[styles.privacyBadge, { backgroundColor: colors.mutedForeground + "18" }]}>
                    <Ionicons name="lock-closed" size={11} color={colors.mutedForeground} />
                    <Text style={[styles.privacyBadgeText, { color: colors.mutedForeground }]}>خاص</Text>
                  </View>
                ) : (
                  <View style={[styles.privacyBadge, { backgroundColor: colors.success + "18" }]}>
                    <Ionicons name="globe-outline" size={11} color={colors.success} />
                    <Text style={[styles.privacyBadgeText, { color: colors.success }]}>عام</Text>
                  </View>
                )}
              </View>
              <View style={styles.metaRight}>
                {isToday && (
                  <View style={[styles.todayBadge, { backgroundColor: colors.tertiary + "22" }]}>
                    <Text style={[styles.todayText, { color: colors.tertiary }]}>اليوم</Text>
                  </View>
                )}
                <View style={[styles.sportBadge, { backgroundColor: theme.badgeBackground }]}>
                  <View style={[styles.sportDot, { backgroundColor: sc }]} />
                  <Text style={[styles.sportBadgeText, { color: sc }]}>{sportLabel(match.sport)}</Text>
                </View>
              </View>
            </View>
            <HighlightText
              text={match.title}
              query={searchQuery}
              style={[styles.cardTitle, { color: colors.onSurface }]}
              highlightStyle={{ fontFamily: "Cairo_700Bold", backgroundColor: "rgba(255,200,0,0.35)" }}
              numberOfLines={1}
            />
          </View>
        </LinearGradient>

        <View style={styles.cardBody}>
          <View style={[styles.infoCard, { backgroundColor: theme.infoBackground }]}>
            <View style={styles.infoRow}>
              <Text style={[styles.infoText, { color: colors.mutedForeground }]}>{match.time}</Text>
              <Ionicons name="time-outline" size={13} color={colors.mutedForeground} />
            </View>
            <View style={styles.infoRow}>
              <Text style={[styles.infoText, { color: colors.mutedForeground }]}>{formatDate(match.date)}</Text>
              <Ionicons name="calendar-outline" size={13} color={colors.mutedForeground} />
            </View>
            <View style={styles.infoRow}>
              <HighlightText
                text={match.venue}
                query={searchQuery}
                style={[styles.infoText, { color: colors.mutedForeground }]}
                highlightStyle={{ fontFamily: "Cairo_700Bold", backgroundColor: "rgba(255,200,0,0.35)" }}
                numberOfLines={1}
              />
              <Ionicons name="location-outline" size={13} color={colors.mutedForeground} />
            </View>
          </View>

          <View style={styles.cardBottom}>
            <View style={styles.spotsSection}>
              <View style={styles.spotsTextRow}>
                <Text style={[styles.spotsRemaining, { color: isFull ? colors.destructive : colors.success }]}>
                  {isFull ? "مكتملة" : `${remaining} مكان`}
                </Text>
                <Text style={[styles.spotsText, { color: colors.onSurfaceVariant }]}>
                  {filled}/{total}
                </Text>
              </View>
              <LiquidProgressBar progress={Math.min(pct, 1)} sport={match.sport} height={6} />
            </View>

            <View style={styles.cardActions}>
              <View style={styles.costOrganizerCol}>
                <Text style={[styles.cost, { color: colors.onSurface }]}>{match.cost} ر.س</Text>
                {match.organizerName ? (
                  <View style={styles.organizerRow}>
                    <Text style={[styles.organizerName, { color: colors.mutedForeground }]} numberOfLines={1}>
                      {match.organizerName}
                    </Text>
                    <Ionicons name="person-circle-outline" size={12} color={colors.mutedForeground} />
                  </View>
                ) : null}
              </View>
              <Pressable
                style={[styles.mapBtn, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}
                onPress={() =>
                  router.push({ pathname: "/match-details", params: { id: match.id, tab: "location" } })
                }
              >
                <Ionicons name="map-outline" size={15} color={colors.secondary} />
              </Pressable>
              {match.joinedByCurrentUser ? (
                <Pressable
                  style={[styles.actionBtn, { backgroundColor: colors.surfaceContainerHigh }]}
                  onPress={onLeave}
                >
                  <Text style={[styles.actionBtnText, { color: colors.mutedForeground }]}>مسجل ✓</Text>
                </Pressable>
              ) : (
                <Pressable
                  style={[
                    styles.actionBtn,
                    { backgroundColor: isFull ? colors.surfaceContainerHigh : "transparent", overflow: "hidden" },
                  ]}
                  onPress={!isFull ? onJoin : undefined}
                  disabled={isFull}
                >
                  {isFull ? (
                    <Text style={[styles.actionBtnText, { color: colors.mutedForeground }]}>مكتملة</Text>
                  ) : (
                    <LinearGradient
                      colors={[colors.primary, colors.primaryContainer]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.gradientBtnInner}
                    >
                      <Text style={[styles.actionBtnText, { color: "#fff" }]}>انضم</Text>
                    </LinearGradient>
                  )}
                </Pressable>
              )}
            </View>
          </View>
        </View>
      </Pressable>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  headerGlass: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerCenter: {
    alignItems: "center",
    flex: 1,
  },
  greetingText: {
    fontSize: 11,
    fontFamily: "Cairo_400Regular",
    lineHeight: 16,
  },
  logoText: { fontSize: 22, fontFamily: "Cairo_900Black", lineHeight: 30 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { fontSize: 9, color: "#fff", fontFamily: "Cairo_700Bold" },
  avatarSmall: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },

  list: { paddingHorizontal: 16, gap: 14 },

  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 18,
    paddingHorizontal: 14,
    height: 46,
  },
  searchIcon: { marginLeft: 4 },
  homeFilterBtn: {
    width: 46,
    height: 46,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    flexShrink: 0,
  },
  homeFilterBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  homeFilterBadgeText: {
    fontSize: 10,
    fontFamily: "Cairo_700Bold",
    color: "#fff",
  },
  searchInput: {
    flex: 1,
    fontFamily: "Cairo_400Regular",
    fontSize: 14,
    paddingHorizontal: 8,
    height: 46,
  },
  clearBtn: { padding: 4 },

  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  filterScroll: { flex: 1 },
  filterList: { gap: 8 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 24 },
  filterText: { fontSize: 12, fontFamily: "Cairo_600SemiBold", lineHeight: 20 },
  filterCount: { fontSize: 11, fontFamily: "Cairo_700Bold" },

  sortBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    flexShrink: 0,
    maxWidth: 120,
  },
  sortBtnText: { fontSize: 11, fontFamily: "Cairo_600SemiBold", flexShrink: 1 },

  sortBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sortDropdown: {
    position: "absolute",
    top: 120,
    right: 16,
    left: 16,
    borderRadius: 18,
    overflow: "hidden",
    zIndex: 999,
  },
  sortOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 13,
  },
  sortOptionText: { fontSize: 14, fontFamily: "Cairo_600SemiBold" },

  offlineBanner: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    padding: 12,
    borderRadius: 14,
    marginBottom: 10,
  },
  offlineBannerText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Cairo_600SemiBold",
    textAlign: "right",
    lineHeight: 20,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    marginBottom: 4,
  },
  sectionHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Cairo_700Bold",
    lineHeight: 24,
  },
  sectionCountBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
  },
  sectionCountText: {
    fontSize: 12,
    fontFamily: "Cairo_700Bold",
  },

  sectionEmpty: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 20,
  },
  sectionEmptyText: {
    fontSize: 13,
    fontFamily: "Cairo_400Regular",
  },

  empty: { alignItems: "center", gap: 16, paddingTop: 50, paddingHorizontal: 20 },
  emptyIconWrap: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontSize: 18, fontFamily: "Cairo_700Bold", textAlign: "center" },
  emptySubtitle: { fontSize: 14, fontFamily: "Cairo_400Regular", textAlign: "center", lineHeight: 24 },
  emptyCreateBtn: { borderRadius: 24, overflow: "hidden", marginTop: 4 },
  emptyCreateBtnGradient: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  emptyCreateBtnText: { fontSize: 15, fontFamily: "Cairo_700Bold", color: "#fff" },
  emptyExploreBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
  },
  emptyExploreBtnText: { fontSize: 14, fontFamily: "Cairo_600SemiBold" },

  skeletonCard: {
    borderRadius: 24,
    padding: 16,
    gap: 12,
    marginBottom: 0,
  },
  skeletonTop: { flexDirection: "row", justifyContent: "space-between" },
  skeletonBadge: { width: 70, height: 24, borderRadius: 12 },
  skeletonBadgeSm: { width: 50, height: 24, borderRadius: 12 },
  skeletonTitle: { height: 22, borderRadius: 8, width: "70%" },
  skeletonInfo: { borderRadius: 14, padding: 12, gap: 10 },
  skeletonRow: { height: 14, borderRadius: 7 },
  skeletonBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  skeletonProgress: { flex: 1, height: 8, borderRadius: 4, overflow: "hidden" },
  skeletonProgressFill: { height: 8, borderRadius: 4, width: "40%" },
  skeletonBtn: { width: 70, height: 36, borderRadius: 20 },

  card: { borderRadius: 20, padding: 0, overflow: "hidden" },
  cardPressable: { overflow: "hidden" },
  cardGradientHeader: { padding: 16, gap: 8 },
  cardBody: { padding: 14, gap: 12 },
  cardTop: { gap: 8 },
  cardMeta: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  metaLeft: { flexDirection: "row", gap: 6 },
  metaRight: { flexDirection: "row", gap: 6, alignItems: "center" },
  privacyBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 24,
  },
  privacyBadgeText: { fontSize: 11, fontFamily: "Cairo_600SemiBold" },
  fullBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 24,
  },
  fullBadgeText: { fontSize: 11, fontFamily: "Cairo_700Bold" },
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
  todayBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 24 },
  todayText: { fontSize: 12, fontFamily: "Cairo_700Bold" },
  cardTitle: { fontSize: 18, fontFamily: "Cairo_700Bold", textAlign: "right", lineHeight: 28 },

  infoCard: { borderRadius: 16, padding: 12, gap: 10 },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 6, justifyContent: "flex-end" },
  infoText: { fontSize: 13, fontFamily: "Cairo_400Regular", textAlign: "right", lineHeight: 20 },

  cardBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  spotsSection: { flex: 1, gap: 6 },
  spotsTextRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  spotsText: { fontSize: 12, fontFamily: "Cairo_600SemiBold" },
  spotsRemaining: { fontSize: 12, fontFamily: "Cairo_700Bold" },
  progressBg: { height: 8, borderRadius: 4, overflow: "hidden" },
  progressFill: { height: 8, borderRadius: 4 },

  cardActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  costOrganizerCol: { gap: 2 },
  cost: { fontSize: 14, fontFamily: "Cairo_700Bold" },
  organizerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    justifyContent: "flex-end",
  },
  organizerName: {
    fontSize: 11,
    fontFamily: "Cairo_400Regular",
    maxWidth: 80,
  },
  mapBtn: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  actionBtn: { borderRadius: 24, overflow: "hidden" },
  actionBtnText: { fontSize: 13, fontFamily: "Cairo_700Bold", paddingHorizontal: 16, paddingVertical: 9 },
  gradientBtnInner: { paddingHorizontal: 16, paddingVertical: 9 },

  fab: {
    position: "absolute",
    right: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    overflow: "hidden",
  },
  fabPressable: { width: 58, height: 58, borderRadius: 29, overflow: "hidden" },
  fabGradient: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
  },

  toast: {
    position: "absolute",
    bottom: 110,
    left: 20,
    right: 20,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 999,
  },
  toastText: { color: "#fff", fontFamily: "Cairo_700Bold", fontSize: 14, textAlign: "center" },
});
