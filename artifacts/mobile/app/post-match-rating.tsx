import { useApp, RatingType, reliabilityColor, formatDate, sportLabel, MatchPlayer, AttendanceStatus, PaymentStatus } from "@/context/AppContext";
import type { Match } from "@/context/AppContext";
import { api } from "@/services/api";
import { useColors } from "@/hooks/useColors";
import { neu, BG } from "@/constants/neu";
import { getSportTheme } from "@/constants/sportTheme";
import { SurfaceCard } from "@/components/SurfaceCard";
import { SportGradientButton } from "@/components/SportGradientButton";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Animated, DimensionValue, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const RATING_OPTIONS: {
  key: RatingType;
  label: string;
  desc: string;
  emoji: string;
  icon: "color-palette-outline" | "shield-outline" | "flash-outline";
  color: string;
}[] = [
  { key: "artist", label: "الفنان", desc: "ماهر ومبدع في اللعب", emoji: "🎨", icon: "color-palette-outline", color: "#7B1FA2" },
  { key: "rock", label: "الصخرة", desc: "موثوق ومثابر دائماً", emoji: "🗿", icon: "shield-outline", color: "#1565C0" },
  { key: "bolt", label: "البرق", desc: "سريع وقوي الأداء", emoji: "⚡", icon: "flash-outline", color: "#F57F17" },
];

interface ConfettiDotStyle {
  backgroundColor: string;
  width: number;
  height: number;
  borderRadius: number;
  position: "absolute";
  left: DimensionValue;
  bottom: DimensionValue;
}

function ConfettiDot({ anim, dotStyle }: { anim: Animated.Value; dotStyle: ConfettiDotStyle }) {
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [0, -180] });
  const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [0, (Math.random() - 0.5) * 200] });
  const opacity = anim.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] });
  const scale = anim.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0.6] });
  return (
    <Animated.View
      style={[
        dotStyle,
        { opacity, transform: [{ translateY }, { translateX }, { scale }] },
      ]}
    />
  );
}

export default function PostMatchRatingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { matches, user, submitRatings } = useApp();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const contextMatch = matches.find((m) => m.id === id);
  const [apiMatch, setApiMatch] = useState<Match | null>(null);
  const [loadingMatch, setLoadingMatch] = useState(!!id);
  const [fetchError, setFetchError] = useState(false);
  const [ratings, setRatings] = useState<Record<string, RatingType | null>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const confettiAnim = useRef(new Animated.Value(0)).current;
  const successScale = useRef(new Animated.Value(0)).current;
  const successOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!id) {
      setLoadingMatch(false);
      return;
    }
    setLoadingMatch(true);
    setFetchError(false);
    api.getMatch(id).then((res) => {
      const m = res.match;
      const players: MatchPlayer[] = (m.players ?? []).map((p) => ({
        id: p.id,
        nickname: p.nickname,
        sports: [],
        sportProfiles: {},
        matchesPlayed: p.matchesPlayed ?? 0,
        reliability: p.reliability,
        badges: p.badges ?? [],
        rating: { artist: 0, rock: 0, bolt: 0 },
        attendance: p.attendance as AttendanceStatus,
        paymentStatus: p.paymentStatus as PaymentStatus,
        position: p.position,
      }));
      setApiMatch({
        id: m.id,
        title: m.title,
        sport: m.sport as Match["sport"],
        date: new Date(m.date),
        time: m.time,
        venue: m.venue,
        location: m.location,
        maxPlayers: m.maxPlayers,
        cost: m.cost,
        isPublic: m.isPublic,
        organizerId: m.organizerId,
        organizerName: m.organizerName,
        organizerReliability: m.organizerReliability,
        players,
        status: m.status as Match["status"],
        joinedByCurrentUser: m.joinedByCurrentUser ?? contextMatch?.joinedByCurrentUser ?? false,
        sessionType: m.sessionType,
        matchFormat: m.matchFormat,
        description: m.description,
        invitedGroupId: m.invitedGroupId,
      });
    }).catch(() => {
      if (!contextMatch) setFetchError(true);
    }).finally(() => setLoadingMatch(false));
  }, [id]);

  const match = apiMatch ?? contextMatch;

  if (loadingMatch && !match) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "transparent" }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (fetchError || !match) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 16, paddingHorizontal: 32, backgroundColor: "transparent" }}>
        <Ionicons name="wifi-outline" size={48} color={colors.mutedForeground} />
        <Text style={{ color: colors.onSurface, fontFamily: "Cairo_700Bold", fontSize: 16, textAlign: "center" }}>
          تعذّر تحميل بيانات المباراة
        </Text>
        <Pressable
          onPress={() => router.back()}
          style={{ backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 24 }}
        >
          <Text style={{ color: "#fff", fontFamily: "Cairo_700Bold", fontSize: 14 }}>العودة</Text>
        </Pressable>
      </View>
    );
  }

  const sportTheme = getSportTheme(match.sport);
  const currentUserId = user?.id ?? "currentUser";
  const isFreeMatch = match.cost === 0;
  const otherPlayers = match.players.filter(
    (p) => p.id !== currentUserId && p.attendance === "present" && (isFreeMatch || p.paymentStatus === "paid")
  );
  const hasAttendanceRecorded = match.players.some((p) => p.attendance !== "pending" || p.paymentStatus !== "pending");

  const ratedCount = Object.values(ratings).filter(Boolean).length;
  const totalPlayers = otherPlayers.length;
  const hasAnyRating = ratedCount > 0;
  const progressPct = totalPlayers > 0 ? ratedCount / totalPlayers : 0;

  const CONFETTI_COLORS = ["#7B1FA2", "#1565C0", "#F57F17", "#2E7D32", "#C62828", "#0288D1"];
  const CONFETTI_DOTS: { id: number; dotStyle: ConfettiDotStyle }[] = Array.from({ length: 18 }, (_, i) => {
    const size = 8 + (i % 4) * 3;
    return {
      id: i,
      dotStyle: {
        backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        width: size,
        height: size,
        borderRadius: size / 2,
        position: "absolute" as const,
        left: `${5 + (i * 5.5) % 90}%` as DimensionValue,
        bottom: "40%" as DimensionValue,
      },
    };
  });

  function handleRate(playerId: string, type: RatingType) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setRatings((prev) => ({ ...prev, [playerId]: prev[playerId] === type ? null : type }));
  }

  async function handleSubmit() {
    if (!match || !hasAnyRating) return;
    setSubmitting(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const batchRatings: Record<string, RatingType> = {};
    for (const [playerId, ratingType] of Object.entries(ratings)) {
      if (ratingType) batchRatings[playerId] = ratingType;
    }

    try {
      await submitRatings(match.id, batchRatings);
    } catch (err) {
      setSubmitting(false);
      const msg = err instanceof Error ? err.message : "تعذّر إرسال التقييمات، يرجى المحاولة مجدداً";
      Alert.alert("خطأ", msg);
      return;
    }

    setSubmitted(true);

    Animated.parallel([
      Animated.spring(successScale, { toValue: 1, tension: 60, friction: 7, useNativeDriver: true }),
      Animated.timing(successOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.timing(confettiAnim, { toValue: 1, duration: 1200, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start(() => {
      setSubmitting(false);
      setTimeout(() => router.back(), 1000);
    });
  }

  if (submitted) {
    return (
      <View style={[styles.successScreen, { backgroundColor: "transparent" }]}>
        {CONFETTI_DOTS.map((dot) => (
          <ConfettiDot
            key={dot.id}
            anim={confettiAnim}
            dotStyle={dot.dotStyle}
          />
        ))}

        <Animated.View style={{ alignItems: "center", gap: 20, transform: [{ scale: successScale }], opacity: successOpacity }}>
          <View style={[styles.successIconOuter, neu.raised, { backgroundColor: BG }]}>
            <LinearGradient
              colors={[sportTheme.cardGradientStart, sportTheme.cardGradientEnd]}
              style={styles.successIconGradient}
            >
              <Ionicons name="checkmark-circle" size={52} color="#fff" />
            </LinearGradient>
          </View>
          <Text style={[styles.successTitle, { color: colors.onSurface }]}>شكراً على تقييمك!</Text>
          <Text style={[styles.successSub, { color: colors.mutedForeground }]}>
            يساعد تقييمك في بناء{"\n"}مجتمع رياضي موثوق
          </Text>
          <View style={[styles.successStatRow, neu.raisedSm, { backgroundColor: BG }]}>
            <Text style={[styles.successStatLabel, { color: colors.mutedForeground }]}>عدد اللاعبين الذين قيّمتهم</Text>
            <Text style={[styles.successStatValue, { color: sportTheme.primary }]}>{ratedCount}</Text>
          </View>
        </Animated.View>
      </View>
    );
  }

  const formattedDate = formatDate(match.date);

  return (
    <View style={[styles.container, { backgroundColor: "transparent" }]}>
      <LinearGradient
        colors={[sportTheme.cardGradientStart, sportTheme.cardGradientEnd + "CC"]}
        style={[styles.headerGradient, { paddingTop: topPad + 6 }]}
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: "rgba(255,255,255,0.25)" }]}>
            <Ionicons name="chevron-forward" size={22} color="#fff" />
          </Pressable>
          <Text style={styles.headerTitle}>تقييم اللاعبين</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.matchSummary}>
          <Text style={styles.matchSummaryTitle}>{match.title}</Text>
          <View style={styles.matchSummaryDetails}>
            <View style={styles.matchSummaryItem}>
              <Ionicons name="calendar-outline" size={13} color="rgba(255,255,255,0.85)" />
              <Text style={styles.matchSummaryText}>{formattedDate}</Text>
            </View>
            <Text style={styles.matchSummaryDot}>·</Text>
            <View style={styles.matchSummaryItem}>
              <Ionicons name="location-outline" size={13} color="rgba(255,255,255,0.85)" />
              <Text style={styles.matchSummaryText}>{match.venue}</Text>
            </View>
            <Text style={styles.matchSummaryDot}>·</Text>
            <View style={styles.matchSummaryItem}>
              <Ionicons name="football-outline" size={13} color="rgba(255,255,255,0.85)" />
              <Text style={styles.matchSummaryText}>{sportLabel(match.sport)}</Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: botPad + 110 }]}
        showsVerticalScrollIndicator={false}
      >
        {totalPlayers > 0 && (
          <View style={[styles.progressContainer, neu.raisedSm, { backgroundColor: BG }]}>
            <View style={styles.progressHeader}>
              <Text style={[styles.progressTitle, { color: colors.onSurface }]}>تقدم التقييم</Text>
              <Text style={[styles.progressCount, { color: sportTheme.primary }]}>
                {ratedCount} من {totalPlayers} لاعب
              </Text>
            </View>
            <View style={[styles.progressTrack, { backgroundColor: sportTheme.primaryContainer }]}>
              {ratedCount > 0 && (
                <View
                  style={[
                    styles.progressFill,
                    {
                      backgroundColor: sportTheme.primary,
                      width: `${Math.round(progressPct * 100)}%` as DimensionValue,
                    },
                  ]}
                />
              )}
            </View>
          </View>
        )}

        {otherPlayers.length === 0 ? (
          <View style={[styles.noPlayers, neu.inset, { backgroundColor: BG }]}>
            <Ionicons name="people-outline" size={44} color={colors.mutedForeground} />
            <Text style={[styles.noPlayersText, { color: colors.mutedForeground }]}>
              {hasAttendanceRecorded
                ? isFreeMatch
                  ? "لا يوجد لاعبون حضروا المباراة لتقييمهم"
                  : "لا يوجد لاعبون حضروا ودفعوا رسوم المباراة لتقييمهم"
                : "لم يُسجَّل حضور اللاعبين بعد"}
            </Text>
          </View>
        ) : (
          otherPlayers.map((player) => {
            const relColor = reliabilityColor(player.reliability, colors);
            const selected = ratings[player.id];
            const selectedOpt = selected ? RATING_OPTIONS.find((o) => o.key === selected) ?? null : null;
            const position = player.position || (player.sportProfiles[match.sport]?.position ?? "لاعب");

            return (
              <SurfaceCard key={player.id} elevated style={styles.playerCard}>
                <View style={styles.playerHeader}>
                  <View style={styles.playerInfo}>
                    <Text style={[styles.playerName, { color: colors.onSurface }]}>{player.nickname}</Text>
                    <View style={styles.playerMeta}>
                      <View style={[styles.positionBadge, { backgroundColor: sportTheme.pillBackground }]}>
                        <Text style={[styles.positionText, { color: sportTheme.pillForeground }]}>{position}</Text>
                      </View>
                      <View style={[styles.relBadge, { backgroundColor: relColor + "18" }]}>
                        <Text style={[styles.relText, { color: relColor }]}>
                          {player.reliability !== null ? `${player.reliability}% موثوقية` : "لاعب جديد"}
                        </Text>
                      </View>
                    </View>
                    {player.badges.length > 0 && (
                      <View style={styles.badgesRow}>
                        {player.badges.map((badge) => {
                          const opt = RATING_OPTIONS.find((r) => r.key === badge);
                          if (!opt) return null;
                          return (
                            <View key={badge} style={[styles.badgeChip, neu.insetSm, { backgroundColor: BG }]}>
                              <Text style={styles.badgeEmoji}>{opt.emoji}</Text>
                              <Text style={[styles.badgeChipText, { color: opt.color }]}>{opt.label}</Text>
                            </View>
                          );
                        })}
                      </View>
                    )}
                  </View>

                  <View style={[styles.playerAvatar, { backgroundColor: sportTheme.primaryContainer }]}>
                    <Text style={[styles.playerInitial, { color: sportTheme.primary }]}>
                      {player.nickname.charAt(0)}
                    </Text>
                  </View>
                </View>

                {selectedOpt && (
                  <View style={[styles.selectedBanner, { backgroundColor: selectedOpt.color + "18" }]}>
                    <Text style={styles.selectedBannerEmoji}>{selectedOpt.emoji}</Text>
                    <Text style={[styles.selectedBannerText, { color: selectedOpt.color }]}>
                      تم اختيار "{selectedOpt.label}"
                    </Text>
                  </View>
                )}

                <View style={styles.ratingOptions}>
                  {RATING_OPTIONS.map((opt) => {
                    const isSelected = selected === opt.key;
                    return (
                      <Pressable
                        key={opt.key}
                        style={[
                          styles.ratingCard,
                          isSelected ? neu.inset : neu.raisedSm,
                          { backgroundColor: BG },
                          isSelected && { backgroundColor: opt.color + "10" },
                        ]}
                        onPress={() => handleRate(player.id, opt.key)}
                        android_ripple={{ color: opt.color + "20" }}
                      >
                        <View
                          style={[
                            styles.ratingEmojiWrap,
                            { backgroundColor: isSelected ? opt.color + "20" : opt.color + "0D", borderRadius: 14 },
                          ]}
                        >
                          <Text style={styles.ratingEmoji}>{opt.emoji}</Text>
                        </View>
                        <Text style={[styles.ratingLabel, { color: isSelected ? opt.color : colors.onSurfaceVariant }]}>
                          {opt.label}
                        </Text>
                        <Text
                          style={[styles.ratingDesc, { color: isSelected ? opt.color + "BB" : colors.mutedForeground }]}
                          numberOfLines={2}
                        >
                          {opt.desc}
                        </Text>
                        {isSelected && (
                          <View style={[styles.checkMark, { backgroundColor: opt.color }]}>
                            <Ionicons name="checkmark" size={10} color="#fff" />
                          </View>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              </SurfaceCard>
            );
          })
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: botPad + 12, backgroundColor: BG }]}>
        <SportGradientButton
          label={`إرسال التقييمات${ratedCount > 0 ? ` (${ratedCount})` : ""}`}
          gradientStart={sportTheme.cardGradientStart}
          gradientEnd={sportTheme.cardGradientEnd}
          onPress={handleSubmit}
          disabled={!hasAnyRating}
          loading={submitting}
          style={{ flex: 1 }}
        />
        <Pressable
          style={[styles.skipBtn, neu.raisedSm, { backgroundColor: BG }]}
          onPress={() => router.back()}
        >
          <Text style={[styles.skipText, { color: colors.mutedForeground }]}>تخطي التقييم</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  headerGradient: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Cairo_700Bold",
    color: "#fff",
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },

  matchSummary: {
    gap: 8,
  },
  matchSummaryTitle: {
    fontSize: 20,
    fontFamily: "Cairo_700Bold",
    color: "#fff",
    textAlign: "right",
  },
  matchSummaryDetails: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 4,
    justifyContent: "flex-end",
  },
  matchSummaryItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  matchSummaryText: {
    fontSize: 12,
    fontFamily: "Cairo_400Regular",
    color: "rgba(255,255,255,0.9)",
  },
  matchSummaryDot: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 14,
  },

  scroll: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 14,
  },

  progressContainer: {
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  progressTitle: {
    fontSize: 13,
    fontFamily: "Cairo_700Bold",
  },
  progressCount: {
    fontSize: 13,
    fontFamily: "Cairo_700Bold",
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },

  noPlayers: {
    borderRadius: 18,
    padding: 30,
    alignItems: "center",
    gap: 12,
  },
  noPlayersText: {
    fontSize: 14,
    fontFamily: "Cairo_400Regular",
    textAlign: "center",
  },

  playerCard: {
    borderRadius: 20,
    padding: 14,
    gap: 14,
    backgroundColor: "#fff",
  },
  playerHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  playerInfo: {
    flex: 1,
    alignItems: "flex-end",
    gap: 6,
    marginLeft: 12,
  },
  playerName: {
    fontSize: 16,
    fontFamily: "Cairo_700Bold",
    textAlign: "right",
  },
  playerMeta: {
    flexDirection: "row",
    gap: 6,
    flexWrap: "wrap",
    justifyContent: "flex-end",
  },
  positionBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 50,
  },
  positionText: {
    fontSize: 11,
    fontFamily: "Cairo_700Bold",
  },
  relBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 50,
  },
  relText: {
    fontSize: 11,
    fontFamily: "Cairo_700Bold",
  },
  badgesRow: {
    flexDirection: "row",
    gap: 4,
    flexWrap: "wrap",
    justifyContent: "flex-end",
  },
  badgeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  badgeEmoji: {
    fontSize: 10,
  },
  badgeChipText: {
    fontSize: 10,
    fontFamily: "Cairo_700Bold",
  },
  playerAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  playerInitial: {
    fontSize: 22,
    fontFamily: "Cairo_700Bold",
  },

  selectedBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 10,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  selectedBannerEmoji: {
    fontSize: 14,
  },
  selectedBannerText: {
    fontSize: 12,
    fontFamily: "Cairo_700Bold",
  },

  ratingOptions: {
    flexDirection: "row",
    gap: 8,
  },
  ratingCard: {
    flex: 1,
    borderRadius: 16,
    padding: 10,
    alignItems: "center",
    gap: 6,
    position: "relative",
  },
  ratingEmojiWrap: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
  },
  ratingEmoji: {
    fontSize: 22,
  },
  ratingLabel: {
    fontSize: 13,
    fontFamily: "Cairo_700Bold",
  },
  ratingDesc: {
    fontSize: 10,
    fontFamily: "Cairo_400Regular",
    textAlign: "center",
    lineHeight: 14,
  },
  checkMark: {
    position: "absolute",
    top: 6,
    left: 6,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },

  footer: {
    paddingHorizontal: 16,
    gap: 10,
    paddingTop: 12,
  },
  skipBtn: {
    paddingVertical: 12,
    borderRadius: 50,
    alignItems: "center",
  },
  skipText: {
    fontSize: 14,
    fontFamily: "Cairo_400Regular",
  },

  successScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 0,
    overflow: "hidden",
  },
  successIconOuter: {
    width: 100,
    height: 100,
    borderRadius: 50,
    overflow: "hidden",
  },
  successIconGradient: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  successTitle: {
    fontSize: 26,
    fontFamily: "Cairo_700Bold",
    marginTop: 20,
  },
  successSub: {
    fontSize: 15,
    fontFamily: "Cairo_400Regular",
    textAlign: "center",
    lineHeight: 24,
    marginTop: 4,
  },
  successStatRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 14,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 10,
  },
  successStatLabel: {
    fontSize: 13,
    fontFamily: "Cairo_400Regular",
  },
  successStatValue: {
    fontSize: 20,
    fontFamily: "Cairo_700Bold",
  },
});
