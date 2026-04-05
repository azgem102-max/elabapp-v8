import { useApp, sportLabel, reliabilityColor, reliabilityLabel, formatDate } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import themeColors from "@/constants/colors";
import { neu } from "@/constants/neu";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import { ActivityIndicator, Dimensions, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient as SvgLinearGradient, Line, Polygon, Stop, Text as SvgText } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");

const RATING_LABELS = { artist: "الفنان", rock: "الصخرة", bolt: "البرق" };
const RATING_ICONS = { artist: "color-palette-outline" as const, rock: "shield-outline" as const, bolt: "flash-outline" as const };
const tc = themeColors.light;
const RATING_COLORS = { artist: "#7B1FA2", rock: "#1565C0", bolt: "#F57F17" };
const RATING_BG = { artist: "#F3E5F5", rock: "#E3F2FD", bolt: "#FFF8E1" };

const SPORT_COLORS: Record<string, { main: string; light: string; container: string }> = {
  football: { main: tc.football, light: tc.primaryLight, container: tc.footballContainer },
  padel: { main: tc.padel, light: tc.padelLight, container: tc.padelContainer },
  tennis: { main: tc.tennis, light: tc.tennisLight, container: tc.tennisContainer },
};

function CircularProgress({ size, strokeWidth, progress, color, bg }: {
  size: number;
  strokeWidth: number;
  progress: number;
  color: string;
  bg: string;
}) {
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (progress / 100) * circumference;
  const cx = size / 2;
  const cy = size / 2;

  return (
    <Svg width={size} height={size} style={{ position: "absolute" }}>
      <Defs>
        <SvgLinearGradient id="progGrad" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor={color} stopOpacity="1" />
          <Stop offset="100%" stopColor={color} stopOpacity="0.6" />
        </SvgLinearGradient>
      </Defs>
      <Circle cx={cx} cy={cy} r={r} fill="none" stroke={bg} strokeWidth={strokeWidth} />
      <Circle
        cx={cx} cy={cy} r={r}
        fill="none"
        stroke="url(#progGrad)"
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform={`rotate(-90 ${cx} ${cy})`}
      />
    </Svg>
  );
}

function RadarChart({ scores }: { scores: { label: string; value: number }[] }) {
  const colors = useColors();
  const size = width * 0.58;
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.36;
  const n = scores.length;

  function getPoint(idx: number, radius: number) {
    const angle = (idx * 2 * Math.PI) / n - Math.PI / 2;
    return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
  }

  const gridLevels = [0.25, 0.5, 0.75, 1];
  const polygonPoints = scores.map((s, i) => {
    const pt = getPoint(i, (s.value / 100) * r);
    return `${pt.x},${pt.y}`;
  }).join(" ");

  return (
    <Svg width={size} height={size}>
      <Defs>
        <SvgLinearGradient id="radarFill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={colors.primary} stopOpacity="0.25" />
          <Stop offset="100%" stopColor={colors.primary} stopOpacity="0.08" />
        </SvgLinearGradient>
      </Defs>
      {gridLevels.map((level, li) => {
        const pts = scores.map((_, i) => {
          const pt = getPoint(i, level * r);
          return `${pt.x},${pt.y}`;
        }).join(" ");
        return (
          <Polygon
            key={level}
            points={pts}
            fill="none"
            stroke={li === gridLevels.length - 1 ? colors.primary + "20" : colors.primary + "12"}
            strokeWidth={li === gridLevels.length - 1 ? 1.5 : 1}
          />
        );
      })}
      {scores.map((_, i) => {
        const outer = getPoint(i, r);
        return <Line key={i} x1={cx} y1={cy} x2={outer.x} y2={outer.y} stroke={colors.primary + "18"} strokeWidth={1} />;
      })}
      <Polygon points={polygonPoints} fill="url(#radarFill)" stroke={colors.primary} strokeWidth={2.5} strokeLinejoin="round" />
      {scores.map((s, i) => {
        const pt = getPoint(i, r + 22);
        return (
          <SvgText
            key={i}
            x={pt.x}
            y={pt.y + 4}
            textAnchor="middle"
            fontSize={11}
            fill={colors.onSurface}
            fontFamily="Cairo_700Bold"
            fontWeight="700"
          >
            {s.label}
          </SvgText>
        );
      })}
      {scores.map((s, i) => {
        const pt = getPoint(i, (s.value / 100) * r);
        return (
          <Circle key={`dot-${i}`} cx={pt.x} cy={pt.y} r={4} fill={colors.primary} stroke="#fff" strokeWidth={1.5} />
        );
      })}
    </Svg>
  );
}

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout, matches, refreshProfile, refreshMatches } = useApp();
  const [loadError, setLoadError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      setLoadError(false);
      setIsLoading(true);
      Promise.all([
        refreshProfile().catch(() => { setLoadError(true); }),
        refreshMatches().catch(() => {}),
      ]).finally(() => setIsLoading(false));
    }, [refreshProfile, refreshMatches])
  );
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 84 : insets.bottom + 60;

  if (!user && isLoading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!user && loadError) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 16, paddingHorizontal: 32 }}>
        <Ionicons name="cloud-offline-outline" size={52} color={colors.mutedForeground} />
        <Text style={{ fontSize: 18, fontFamily: "Cairo_700Bold", color: colors.onSurface, textAlign: "center" }}>
          تعذّر تحميل الملف الشخصي
        </Text>
        <Text style={{ fontSize: 14, fontFamily: "Cairo_400Regular", color: colors.mutedForeground, textAlign: "center" }}>
          تحقق من اتصالك بالإنترنت وحاول مجدداً
        </Text>
        <Pressable
          style={[neu.raisedSm, { backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 24 }]}
          onPress={() => {
            setLoadError(false);
            setIsLoading(true);
            refreshProfile().catch(() => setLoadError(true)).finally(() => setIsLoading(false));
          }}
        >
          <Text style={{ fontSize: 15, fontFamily: "Cairo_700Bold", color: "#fff" }}>إعادة المحاولة</Text>
        </Pressable>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 16, paddingHorizontal: 32 }}>
        <Ionicons name="person-circle-outline" size={64} color={colors.mutedForeground} />
        <Text style={{ fontSize: 18, fontFamily: "Cairo_700Bold", color: colors.onSurface, textAlign: "center" }}>
          تعذّر تحميل الملف الشخصي
        </Text>
        <Text style={{ fontSize: 14, fontFamily: "Cairo_400Regular", color: colors.mutedForeground, textAlign: "center" }}>
          تحقق من اتصالك بالإنترنت وحاول مجدداً
        </Text>
        <Pressable
          style={[neu.raisedSm, { backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 24 }]}
          onPress={() => {
            setLoadError(false);
            setIsLoading(true);
            Promise.all([
              refreshProfile().catch(() => setLoadError(true)),
              refreshMatches().catch(() => {}),
            ]).finally(() => setIsLoading(false));
          }}
        >
          <Text style={{ fontSize: 15, fontFamily: "Cairo_700Bold", color: "#fff" }}>إعادة المحاولة</Text>
        </Pressable>
      </View>
    );
  }

  const recentMatches = matches
    .filter((m) => m.joinedByCurrentUser)
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, 5);

  const organizedMatches = matches.filter((m) => m.organizerId === user.id);
  const totalOrganized = organizedMatches.length;
  const avgAttendance = totalOrganized > 0
    ? Math.round(organizedMatches.reduce((sum, m) => {
        const present = m.players.filter((p) => p.attendance === "present").length;
        return sum + (m.players.length > 0 ? (present / m.players.length) * 100 : 0);
      }, 0) / totalOrganized)
    : 0;

  const relColor = reliabilityColor(user.reliability, colors);
  const relLabel = reliabilityLabel(user.reliability);
  const relValue = user.reliability ?? 0;

  const totalRatings = user.rating.artist + user.rating.rock + user.rating.bolt;
  const organizerRating = totalRatings > 0
    ? (Math.min(5, totalRatings / Math.max(1, user.matchesPlayed) * 2 + 2.5)).toFixed(1)
    : null;
  const spiritScore = totalRatings > 0
    ? Math.min(100, Math.round((user.rating.artist / totalRatings) * 100 + user.rating.bolt * 2))
    : 50;
  const radarScores = [
    { label: "الحضور", value: user.reliability ?? 50 },
    { label: "التقييم", value: Math.min(100, totalRatings * 3) },
    { label: "الخبرة", value: Math.min(100, user.matchesPlayed * 4) },
    { label: "الانضباط", value: user.reliability ?? 60 },
    { label: "الروح", value: spiritScore },
  ];

  const attendanceRate = user.reliability ?? 0;
  const avgRating = totalRatings > 0 ? (totalRatings / 3).toFixed(1) : "—";

  const menuItems = [
    { icon: "create-outline" as const, label: "تعديل الملف الشخصي", route: "/settings", color: colors.primary, params: { openEdit: "1" } },
    { icon: "notifications-outline" as const, label: "الإشعارات", route: "/notifications", color: colors.secondary, params: undefined },
    { icon: "settings-outline" as const, label: "الإعدادات", route: "/settings", color: colors.tertiary, params: undefined },
    { icon: "shield-outline" as const, label: "الشروط والخصوصية", route: "/settings", color: colors.mutedForeground, params: { scrollToAbout: "1" } },
  ];

  const AVATAR_SIZE = 92;
  const PROGRESS_SIZE = AVATAR_SIZE + 16;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: "transparent" }]}
      contentContainerStyle={[styles.scroll, { paddingTop: topPad + 12, paddingBottom: botPad }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.heroCard, neu.raised, { backgroundColor: colors.surfaceContainerLow }]}>
        <View style={styles.heroTop}>
          <View style={{ width: PROGRESS_SIZE, height: PROGRESS_SIZE, alignItems: "center", justifyContent: "center" }}>
            <CircularProgress
              size={PROGRESS_SIZE}
              strokeWidth={5}
              progress={relValue}
              color={relColor}
              bg={colors.surfaceContainerHigh}
            />
            <View style={[styles.avatarWrap, { backgroundColor: colors.surfaceContainerHigh, width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: AVATAR_SIZE / 2 }]}>
              {user.avatarUri ? (
                <Image
                  source={{ uri: user.avatarUri }}
                  style={{ width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: AVATAR_SIZE / 2 }}
                />
              ) : (
                <Text style={[styles.avatarInitial, { color: colors.primary }]}>
                  {user.nickname.charAt(0)}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.heroInfo}>
            <Text style={[styles.nickname, { color: colors.onSurface }]} numberOfLines={1}>
              {user.nickname}
            </Text>
            <View style={[styles.relPill, { backgroundColor: relColor + "18" }]}>
              <View style={[styles.relDot, { backgroundColor: relColor }]} />
              <Text style={[styles.relText, { color: relColor }]}>{relLabel}</Text>
            </View>
            <Text style={[styles.subtext, { color: colors.mutedForeground }]}>
              {relValue > 0 ? `موثوقية ${relValue}%` : "عضو جديد"}
            </Text>
            {user.phone ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 }}>
                <Text style={[styles.subtext, { color: colors.mutedForeground }]}>{user.phone}</Text>
                <Ionicons name="call-outline" size={13} color={colors.mutedForeground} />
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.sportsRow}>
          {user.sports.map((sport) => {
            const sc = SPORT_COLORS[sport] ?? { main: colors.primary, light: colors.primaryLight, container: colors.primaryContainer };
            const profile = user.sportProfiles[sport];
            return (
              <View key={sport} style={[styles.sportPill, { backgroundColor: sc.container }]}>
                <View style={[styles.sportDot, { backgroundColor: sc.main }]} />
                <View style={styles.sportPillContent}>
                  <Text style={[styles.sportPillName, { color: sc.main }]}>{sportLabel(sport)}</Text>
                  {profile?.position ? (
                    <Text style={[styles.sportPillPos, { color: sc.main + "99" }]}>{profile.position}</Text>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      </View>

      <View style={[styles.statsCard, neu.raised, { backgroundColor: colors.surfaceContainerLow }]}>
        <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>إحصائياتك</Text>
        <View style={styles.statsGrid}>
          <View style={[styles.statItem, { backgroundColor: colors.surfaceContainerHigh, borderRadius: 18 }]}>
            <Ionicons name="football-outline" size={22} color={colors.primary} />
            <Text style={[styles.statNum, { color: colors.onSurface }]}>{user.matchesPlayed}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>مباراة</Text>
          </View>
          <View style={[styles.statItem, { backgroundColor: colors.surfaceContainerHigh, borderRadius: 18 }]}>
            <Ionicons name="checkmark-circle-outline" size={22} color={relColor} />
            <Text style={[styles.statNum, { color: colors.onSurface }]}>{attendanceRate > 0 ? `${attendanceRate}%` : "—"}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>الحضور</Text>
          </View>
          <View style={[styles.statItem, { backgroundColor: colors.surfaceContainerHigh, borderRadius: 18 }]}>
            <Ionicons name="star-outline" size={22} color={colors.warning} />
            <Text style={[styles.statNum, { color: colors.onSurface }]}>{avgRating}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>متوسط التقييم</Text>
          </View>
        </View>
      </View>

      {totalOrganized > 0 && (
        <View style={[styles.statsCard, neu.raised, { backgroundColor: colors.surfaceContainerLow }]}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, justifyContent: "flex-end", marginBottom: 4 }}>
            <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>كمنظّم</Text>
            <View style={[styles.organizerBadge, { backgroundColor: colors.primary + "18" }]}>
              <Ionicons name="shield-checkmark-outline" size={14} color={colors.primary} />
              <Text style={[styles.organizerBadgeText, { color: colors.primary }]}>منظّم</Text>
            </View>
          </View>
          <View style={styles.statsGrid}>
            <View style={[styles.statItem, { backgroundColor: colors.surfaceContainerHigh, borderRadius: 18 }]}>
              <Ionicons name="calendar-outline" size={22} color={colors.primary} />
              <Text style={[styles.statNum, { color: colors.onSurface }]}>{totalOrganized}</Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>نظّمها</Text>
            </View>
            <View style={[styles.statItem, { backgroundColor: colors.surfaceContainerHigh, borderRadius: 18 }]}>
              <Ionicons name="people-outline" size={22} color={colors.secondary} />
              <Text style={[styles.statNum, { color: colors.onSurface }]}>{avgAttendance > 0 ? `${avgAttendance}%` : "—"}</Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>متوسط الحضور</Text>
            </View>
            <View style={[styles.statItem, { backgroundColor: colors.surfaceContainerHigh, borderRadius: 18 }]}>
              <Ionicons name="star-outline" size={22} color="#F59E0B" />
              <Text style={[styles.statNum, { color: colors.onSurface }]}>{organizerRating ?? "—"}</Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>تقييم المنظّم</Text>
            </View>
          </View>
          {organizedMatches.length > 0 && (
            <Pressable
              style={[styles.viewOrgMatchesBtn, { backgroundColor: colors.primary + "12" }]}
              onPress={() => {
                const latest = organizedMatches.sort((a, b) => b.date.getTime() - a.date.getTime())[0];
                if (latest) router.push({ pathname: "/manage-match", params: { id: latest.id } });
              }}
            >
              <Text style={[styles.viewOrgMatchesBtnText, { color: colors.primary }]}>إدارة آخر مباراة</Text>
              <Ionicons name="chevron-back" size={16} color={colors.primary} />
            </Pressable>
          )}
        </View>
      )}

      <View style={[styles.section, neu.raised, { backgroundColor: colors.surfaceContainerLow }]}>
        <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>مهاراتك الرياضية</Text>
        <View style={[styles.radarWrapper, { backgroundColor: colors.surfaceContainerHigh }]}>
          <RadarChart scores={radarScores} />
        </View>
      </View>

      <View style={[styles.section, neu.raised, { backgroundColor: colors.surfaceContainerLow }]}>
        <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>تقييمات الزملاء</Text>
        <View style={styles.ratingsRow}>
          {(["artist", "rock", "bolt"] as const).map((type) => {
            const earned = user.badges.includes(type);
            return (
              <View key={type} style={[styles.medalCard, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow, opacity: earned ? 1 : 0.6 }]}>
                <View style={[styles.medalIconWrap, { backgroundColor: earned ? RATING_BG[type] : colors.surfaceContainerHigh }]}>
                  <Ionicons name={RATING_ICONS[type]} size={24} color={earned ? RATING_COLORS[type] : colors.mutedForeground} />
                  {earned && (
                    <View style={styles.earnedDot}>
                      <Ionicons name="checkmark" size={9} color="#fff" />
                    </View>
                  )}
                </View>
                <Text style={[styles.medalNum, { color: earned ? RATING_COLORS[type] : colors.mutedForeground }]}>{user.rating[type]}</Text>
                <Text style={[styles.medalLabel, { color: colors.onSurfaceVariant }]}>{RATING_LABELS[type]}</Text>
                {earned && (
                  <View style={[styles.earnedBadge, { backgroundColor: RATING_COLORS[type] + "18" }]}>
                    <Text style={[styles.earnedBadgeText, { color: RATING_COLORS[type] }]}>مكتسبة</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </View>

      {user.sports.length > 0 && (
        <View style={[styles.section, neu.raised, { backgroundColor: colors.surfaceContainerLow }]}>
          <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>رياضاتي</Text>
          <View style={styles.sportsCardsRow}>
            {user.sports.map((sport) => {
              const sc = SPORT_COLORS[sport] ?? { main: colors.primary, light: colors.primaryLight, container: colors.primaryContainer };
              const profile = user.sportProfiles[sport];
              return (
                <View key={sport} style={[styles.sportCard, neu.raisedSm]}>
                  <LinearGradient
                    colors={[sc.light + "40", sc.container]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.sportCardGradient}
                  >
                    <Text style={[styles.sportCardName, { color: sc.main }]}>{sportLabel(sport)}</Text>
                    {profile ? (
                      <>
                        <Text style={[styles.sportCardPos, { color: colors.onSurface }]}>{profile.position}</Text>
                        <View style={[styles.levelBadge, { backgroundColor: sc.main + "20" }]}>
                          <Text style={[styles.levelBadgeText, { color: sc.main }]}>{profile.skillLevel}</Text>
                        </View>
                      </>
                    ) : null}
                  </LinearGradient>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {recentMatches.length > 0 && (
        <View style={[styles.section, neu.raised, { backgroundColor: colors.surfaceContainerLow }]}>
          <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>آخر المباريات</Text>
          {recentMatches.map((m) => {
            const sc = SPORT_COLORS[m.sport] ?? { main: colors.primary, light: colors.primaryLight, container: colors.primaryContainer };
            const isTraining = m.sessionType === "training";
            return (
              <Pressable
                key={m.id}
                style={[styles.matchHistoryRow, neu.raisedSm, { backgroundColor: colors.surfaceContainerLowest ?? colors.surfaceContainerLow }]}
                onPress={() => router.push({ pathname: "/match-details", params: { id: m.id } })}
              >
                <View style={[styles.matchHistoryIcon, { backgroundColor: sc.container }]}>
                  <Ionicons
                    name={isTraining ? "barbell-outline" : "football-outline"}
                    size={18}
                    color={sc.main}
                  />
                </View>
                <View style={styles.matchHistoryInfo}>
                  <Text style={[styles.matchHistoryTitle, { color: colors.onSurface }]} numberOfLines={1}>{m.title}</Text>
                  <Text style={[styles.matchHistoryMeta, { color: colors.mutedForeground }]}>
                    {sportLabel(m.sport)} • {formatDate(m.date)} • {m.venue}
                  </Text>
                </View>
                <View style={[styles.matchHistoryStatus, { backgroundColor: m.status === "completed" ? colors.primary + "18" : sc.container }]}>
                  <Text style={[styles.matchHistoryStatusText, { color: m.status === "completed" ? colors.primary : sc.main }]}>
                    {m.status === "completed" ? "منتهية" : m.status === "today" ? "اليوم" : "قادمة"}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={[styles.menuSection, neu.raised, { backgroundColor: colors.surfaceContainerLow }]}>
        {menuItems.map((item, i) => (
          <Pressable
            key={i}
            style={({ pressed }) => [
              styles.menuItem,
              pressed && { backgroundColor: colors.surfaceContainerHigh },
            ]}
            onPress={() => {
              if (item.params) {
                router.push({ pathname: item.route as "/settings", params: item.params });
              } else {
                router.push(item.route as "/settings" | "/notifications");
              }
            }}
          >
            <Ionicons name="chevron-back" size={16} color={colors.mutedForeground} />
            <Text style={[styles.menuText, { color: colors.onSurface }]}>{item.label}</Text>
            <View style={[styles.menuIconWrap, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}>
              <Ionicons name={item.icon} size={18} color={item.color} />
            </View>
          </Pressable>
        ))}
      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 16, gap: 14 },

  heroCard: { borderRadius: 24, padding: 20, gap: 18 },
  heroTop: { flexDirection: "row", gap: 16, alignItems: "center" },
  avatarWrap: { alignItems: "center", justifyContent: "center" },
  avatarInitial: { fontSize: 36, fontFamily: "Cairo_700Bold" },
  heroInfo: { flex: 1, gap: 6, alignItems: "flex-end" },
  nickname: { fontSize: 24, fontFamily: "Cairo_700Bold", textAlign: "right", lineHeight: 34 },
  relPill: { flexDirection: "row", gap: 6, alignItems: "center", paddingHorizontal: 12, paddingVertical: 5, borderRadius: 24 },
  relDot: { width: 7, height: 7, borderRadius: 3.5 },
  relText: { fontSize: 13, fontFamily: "Cairo_700Bold" },
  subtext: { fontSize: 12, fontFamily: "Cairo_400Regular" },

  sportsRow: { flexDirection: "row", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" },
  sportPill: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 },
  sportDot: { width: 8, height: 8, borderRadius: 4 },
  sportPillContent: { alignItems: "flex-end" },
  sportPillName: { fontSize: 13, fontFamily: "Cairo_700Bold", lineHeight: 20 },
  sportPillPos: { fontSize: 11, fontFamily: "Cairo_400Regular", lineHeight: 16 },

  statsCard: { borderRadius: 24, padding: 20, gap: 14 },
  statsGrid: { flexDirection: "row", gap: 10 },
  statItem: { flex: 1, alignItems: "center", gap: 6, paddingVertical: 14 },
  statNum: { fontSize: 22, fontFamily: "Cairo_700Bold", lineHeight: 30 },
  statLabel: { fontSize: 11, fontFamily: "Cairo_600SemiBold", textAlign: "center" },

  section: { borderRadius: 24, padding: 18, gap: 14 },
  sectionTitle: { fontSize: 18, fontFamily: "Cairo_700Bold", textAlign: "right", lineHeight: 28 },

  radarWrapper: { alignItems: "center", borderRadius: 20, paddingVertical: 12 },

  ratingsRow: { flexDirection: "row", gap: 10 },
  medalCard: { flex: 1, borderRadius: 20, padding: 14, alignItems: "center", gap: 8 },
  medalIconWrap: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center" },
  medalNum: { fontSize: 26, fontFamily: "Cairo_700Bold", lineHeight: 34 },
  medalLabel: { fontSize: 12, fontFamily: "Cairo_600SemiBold" },
  earnedDot: { position: "absolute", bottom: 0, right: 0, width: 16, height: 16, borderRadius: 8, backgroundColor: "#2E7D32", alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: "#fff" },
  earnedBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 50 },
  earnedBadgeText: { fontSize: 10, fontFamily: "Cairo_700Bold" },

  sportsCardsRow: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  sportCard: { flex: 1, minWidth: "28%", borderRadius: 18, overflow: "hidden" },
  sportCardGradient: { paddingHorizontal: 14, paddingVertical: 14, gap: 6, alignItems: "flex-end" },
  sportCardName: { fontSize: 14, fontFamily: "Cairo_700Bold" },
  sportCardPos: { fontSize: 13, fontFamily: "Cairo_600SemiBold", textAlign: "right" },
  levelBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  levelBadgeText: { fontSize: 11, fontFamily: "Cairo_700Bold" },

  menuSection: { borderRadius: 24, overflow: "hidden" },
  menuItem: { flexDirection: "row", alignItems: "center", paddingHorizontal: 18, paddingVertical: 16 },
  menuText: { flex: 1, fontSize: 15, fontFamily: "Cairo_600SemiBold", textAlign: "right", marginHorizontal: 12, lineHeight: 24 },
  menuIconWrap: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },

  logoutBtn: { alignItems: "center", justifyContent: "center", paddingVertical: 16 },
  logoutBtnPressed: { opacity: 0.7 },
  logoutText: { fontSize: 15, fontFamily: "Cairo_600SemiBold" },
  logoutTextUnderline: { textDecorationLine: "underline" },

  organizerBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  organizerBadgeText: { fontSize: 12, fontFamily: "Cairo_700Bold" },
  viewOrgMatchesBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 12, borderRadius: 16, marginTop: 4 },
  viewOrgMatchesBtnText: { fontSize: 14, fontFamily: "Cairo_700Bold" },

  matchHistoryRow: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 16, padding: 12 },
  matchHistoryIcon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  matchHistoryInfo: { flex: 1, alignItems: "flex-end", gap: 3 },
  matchHistoryTitle: { fontSize: 14, fontFamily: "Cairo_700Bold", textAlign: "right" },
  matchHistoryMeta: { fontSize: 12, fontFamily: "Cairo_400Regular", textAlign: "right" },
  matchHistoryStatus: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 50 },
  matchHistoryStatusText: { fontSize: 11, fontFamily: "Cairo_700Bold" },
});
