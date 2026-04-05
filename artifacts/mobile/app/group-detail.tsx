import { useApp, sportColor, sportLabel, reliabilityColor, formatDate } from "@/context/AppContext";
import { api } from "@/services/api";
import { useColors } from "@/hooks/useColors";
import { neu, BG } from "@/constants/neu";
import { getSportTheme } from "@/constants/sportTheme";
import { SportGradientButton } from "@/components/SportGradientButton";
import { MatchCard } from "@/components/glass/MatchCard";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  I18nManager,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type ToastType = { visible: boolean; message: string };
type TabKey = "members" | "matches" | "chat";

interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  time: Date;
}

export default function GroupDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id, showInvite } = useLocalSearchParams<{ id: string; showInvite?: string }>();
  const {
    groups,
    joinGroup,
    leaveGroup,
    matches,
    user,
    inviteMemberToGroup,
    joinMatch,
    allPlayers,
    fetchGroupById,
    removeGroupMember,
    createGroupInviteLink,
  } = useApp();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;
  const [inviteModalVisible, setInviteModalVisible] = useState(showInvite === "1");
  const [toast, setToast] = useState<ToastType>({ visible: false, message: "" });
  const [loadingGroup, setLoadingGroup] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>("members");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const chatScrollRef = useRef<ScrollView>(null);
  const lastMessageTimestampRef = useRef<string | null>(null);
  const chatPollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const group = groups.find((g) => g.id === id);
  const [fetchFailed, setFetchFailed] = useState(false);

  useEffect(() => {
    if (!id) return;
    const needsDetailFetch = !group || !group.members || group.members.length < group.memberCount;
    if (needsDetailFetch) {
      setLoadingGroup(true);
      setFetchFailed(false);
      fetchGroupById(id)
        .then((result) => {
          if (!result) setFetchFailed(true);
        })
        .finally(() => setLoadingGroup(false));
    }
  }, [id]);

  async function loadChatMessages(groupId: string, isInitial = false) {
    try {
      if (isInitial) {
        setChatLoading(true);
        lastMessageTimestampRef.current = null;
      }
      const after = !isInitial && lastMessageTimestampRef.current ? lastMessageTimestampRef.current : undefined;
      const res = await api.getGroupMessages(groupId, after);
      if (res.messages && res.messages.length > 0) {
        const newMsgs: ChatMessage[] = res.messages.map((m) => ({
          id: m.id,
          senderId: m.senderId,
          senderName: m.senderName,
          text: m.text,
          time: new Date(m.createdAt),
        }));
        if (isInitial) {
          setChatMessages(newMsgs);
        } else {
          setChatMessages((prev) => {
            const existingIds = new Set(prev.map((m) => m.id));
            const fresh = newMsgs.filter((m) => !existingIds.has(m.id));
            if (fresh.length === 0) return prev;
            setTimeout(() => chatScrollRef.current?.scrollToEnd({ animated: true }), 100);
            return [...prev, ...fresh];
          });
        }
        const last = res.messages[res.messages.length - 1];
        if (last) lastMessageTimestampRef.current = last.createdAt;
      } else if (isInitial) {
        setChatMessages([]);
      }
    } catch {
    } finally {
      if (isInitial) setChatLoading(false);
    }
  }

  useEffect(() => {
    if (activeTab === "chat" && id && group?.isJoined) {
      loadChatMessages(id, true).then(() => {
        setTimeout(() => chatScrollRef.current?.scrollToEnd({ animated: false }), 100);
      });
      if (chatPollIntervalRef.current) clearInterval(chatPollIntervalRef.current);
      chatPollIntervalRef.current = setInterval(() => {
        loadChatMessages(id, false);
      }, 5000);
    } else {
      if (chatPollIntervalRef.current) {
        clearInterval(chatPollIntervalRef.current);
        chatPollIntervalRef.current = null;
      }
    }
    return () => {
      if (chatPollIntervalRef.current) {
        clearInterval(chatPollIntervalRef.current);
        chatPollIntervalRef.current = null;
      }
    };
  }, [activeTab, id, group?.isJoined]);

  if (loadingGroup) {
    return (
      <View style={[styles.container, { backgroundColor: "transparent", alignItems: "center", justifyContent: "center" }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!group || fetchFailed) {
    return (
      <View style={[styles.container, { backgroundColor: "transparent", alignItems: "center", justifyContent: "center", gap: 16 }]}>
        <Ionicons name="people-outline" size={48} color={colors.mutedForeground} />
        <Text style={{ fontFamily: "Cairo_700Bold", fontSize: 16, color: colors.onSurface }}>المجموعة غير موجودة</Text>
        <Pressable
          onPress={() => router.back()}
          style={[{ paddingHorizontal: 24, paddingVertical: 12, borderRadius: 24 }, neu.raised, { backgroundColor: BG }]}
        >
          <Text style={{ fontFamily: "Cairo_600SemiBold", fontSize: 14, color: colors.primary }}>العودة</Text>
        </Pressable>
      </View>
    );
  }

  const groupSafe = group;
  const sc = sportColor(groupSafe.sport, colors);
  const theme = getSportTheme(groupSafe.sport);
  const currentUserId = user?.id ?? "currentUser";
  const isAdmin = groupSafe.adminId === currentUserId;
  const isMember = groupSafe.isJoined;

  const groupMatchesAll = matches
    .filter((m) => m.invitedGroupId === id && m.status !== "completed")
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  const groupMatches = groupMatchesAll.slice(0, 5);

  const allActivities = groupMatchesAll.map((m) => ({ ...m, _type: "match" as const }));

  const nextActivity = allActivities[0] ?? null;

  function getCountdown(date: Date, time: string): string {
    const [hourStr, minuteStr] = time.replace(/[^\d:]/g, "").split(":");
    const eventDate = new Date(date);
    const hours = parseInt(hourStr ?? "0", 10);
    const minutes = parseInt(minuteStr ?? "0", 10);
    eventDate.setHours(isNaN(hours) ? 0 : hours, isNaN(minutes) ? 0 : minutes, 0, 0);
    const now = new Date();
    const diffMs = eventDate.getTime() - now.getTime();
    if (diffMs <= 0) return "الآن";
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays > 0) {
      const remHours = diffHours % 24;
      if (remHours > 0) return `${diffDays}ي ${remHours}س`;
      return `${diffDays} يوم`;
    }
    if (diffHours > 0) {
      const remMins = diffMins % 60;
      if (remMins > 0) return `${diffHours}س ${remMins}د`;
      return `${diffHours} ساعة`;
    }
    return `${diffMins} دقيقة`;
  }

  const memberIds = new Set(group.members.map((m) => m.id));
  const invitablePlayers = allPlayers.filter((p) => !memberIds.has(p.id) && p.id !== currentUserId);

  function showToast(message: string) {
    setToast({ visible: true, message });
    setTimeout(() => setToast((t) => ({ ...t, visible: false })), 2500);
  }

  async function handleShareGroup() {
    const deepLink = `mobile://group-detail?id=${groupSafe.id}`;
    const shareText = `انضم لمجموعة "${groupSafe.name}" على تطبيق العب!\n${deepLink}`;
    try {
      await Share.share({ message: shareText, title: `مجموعة ${groupSafe.name}` });
    } catch {}
  }

  async function handleShareInviteLink() {
    const token = await createGroupInviteLink(groupSafe.id);
    if (!token) {
      showToast("تعذّر إنشاء رابط الدعوة، حاول مجدداً");
      return;
    }
    const deepLink = `mobile://invite/${token}`;
    const shareText = `أُدعيت للانضمام إلى مجموعة "${groupSafe.name}" على تطبيق العب!\n${deepLink}`;
    try {
      await Share.share({ message: shareText, title: `دعوة لمجموعة ${groupSafe.name}` });
    } catch {}
  }

  function handleJoinGroup() {
    joinGroup(groupSafe.id);
    showToast(`انضممت لمجموعة "${groupSafe.name}" بنجاح ✓`);
  }

  async function handleJoinSession(matchId: string, title: string) {
    const result = await joinMatch(matchId);
    if (result.success) {
      showToast(`تم تسجيلك في "${title}" ✓`);
    } else if (result.alreadyJoined) {
      showToast("أنت مسجل بالفعل في هذه الجلسة");
    } else if (result.isFull) {
      showToast("الجلسة مكتملة، لا توجد أماكن متاحة");
    } else if (result.conflict) {
      showToast(`تعارض في المواعيد مع: ${result.conflict.title}`);
    }
  }

  function handleRemoveMember(memberId: string, memberName: string) {
    Alert.alert("إزالة عضو", `هل أنت متأكد من إزالة "${memberName}" من المجموعة؟`, [
      { text: "إلغاء", style: "cancel" },
      {
        text: "إزالة",
        style: "destructive",
        onPress: async () => {
          await removeGroupMember(groupSafe.id, memberId);
          showToast(`تمت إزالة "${memberName}" من المجموعة`);
        },
      },
    ]);
  }

  async function handleSendChat() {
    const text = chatInput.trim();
    if (!text || chatSending) return;
    setChatInput("");
    setChatSending(true);
    const tempId = "temp_" + Date.now();
    const tempMsg: ChatMessage = {
      id: tempId,
      senderId: currentUserId,
      senderName: user?.nickname ?? "أنت",
      text,
      time: new Date(),
    };
    setChatMessages((prev) => [...prev, tempMsg]);
    setTimeout(() => chatScrollRef.current?.scrollToEnd({ animated: true }), 100);
    try {
      const res = await api.sendGroupMessage(id, text);
      const serverMsg: ChatMessage = {
        id: res.message.id,
        senderId: res.message.senderId,
        senderName: res.message.senderName,
        text: res.message.text,
        time: new Date(res.message.createdAt),
      };
      setChatMessages((prev) => prev.map((m) => m.id === tempId ? serverMsg : m));
      lastMessageTimestampRef.current = res.message.createdAt;
    } catch {
      setChatMessages((prev) => prev.filter((m) => m.id !== tempId));
      showToast("فشل إرسال الرسالة، تحقق من اتصالك");
    } finally {
      setChatSending(false);
    }
  }

  const TABS: { key: TabKey; label: string; count?: number }[] = [
    { key: "members", label: "الأعضاء", count: groupSafe.memberCount },
    { key: "matches", label: "المباريات", count: groupMatchesAll.length },
    { key: "chat", label: "دردشة", count: chatMessages.length > 0 ? chatMessages.length : undefined },
  ];

  return (
    <View style={[styles.container, { backgroundColor: "transparent" }]}>
      <LinearGradient
        colors={[theme.cardGradientStart, theme.cardGradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.hero, { paddingTop: topPad + 8 }]}
      >
        <View style={styles.heroHeader}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name={I18nManager.isRTL ? "chevron-forward" : "chevron-back"} size={24} color="#fff" />
          </Pressable>
          <View style={styles.heroHeaderActions}>
            <Pressable
              style={[styles.pillActionBtn, { backgroundColor: "#ffffff30" }]}
              onPress={handleShareGroup}
            >
              <Ionicons name="share-outline" size={16} color="#fff" />
              <Text style={styles.pillActionBtnText}>شارك</Text>
            </Pressable>
            {isAdmin && (
              <Pressable
                style={[styles.pillActionBtn, { backgroundColor: "#ffffff30" }]}
                onPress={() => setInviteModalVisible(true)}
              >
                <Ionicons name="person-add-outline" size={16} color="#fff" />
                <Text style={styles.pillActionBtnText}>دعوة</Text>
              </Pressable>
            )}
          </View>
        </View>

        <View style={[styles.groupIcon, { backgroundColor: "#ffffff30" }]}>
          <Ionicons name="people" size={34} color="#fff" />
        </View>
        <Text style={styles.groupName}>{groupSafe.name}</Text>

        <View style={styles.heroBadgesRow}>
          <View style={[styles.heroPill, { backgroundColor: "#ffffff25" }]}>
            <Ionicons name="people-outline" size={13} color="#fff" />
            <Text style={styles.heroPillText}>{groupSafe.memberCount} عضو</Text>
          </View>
          <View style={[styles.heroPill, { backgroundColor: "#ffffff25" }]}>
            <Text style={styles.heroPillText}>{sportLabel(groupSafe.sport)}</Text>
          </View>
          {!groupSafe.isPublic && (
            <View style={[styles.heroPill, { backgroundColor: "#ffffff25" }]}>
              <Ionicons name="lock-closed" size={12} color="#fff" />
              <Text style={styles.heroPillText}>خاصة</Text>
            </View>
          )}
          {groupSafe.isPublic && (
            <View style={[styles.heroPill, { backgroundColor: "#ffffff25" }]}>
              <Ionicons name="globe-outline" size={12} color="#fff" />
              <Text style={styles.heroPillText}>عامة</Text>
            </View>
          )}
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: botPad + 90 }]}
        showsVerticalScrollIndicator={false}
      >
        {nextActivity && (
          <Pressable
            style={[styles.nextActivityCard, neu.raisedLg, { backgroundColor: BG }]}
            onPress={() => router.push({ pathname: "/match-details", params: { id: nextActivity.id } })}
          >
            <View style={[styles.nextActivityAccent, { backgroundColor: sc }]} />
            <View style={styles.nextActivityContent}>
              <View style={styles.nextActivityTop}>
                <View style={[styles.nextActivityIconBox, { backgroundColor: sc + "18" }]}>
                  <Ionicons
                    name="football-outline"
                    size={22}
                    color={sc}
                  />
                </View>
                <View style={styles.nextActivityInfo}>
                  <Text style={[styles.nextActivityLabel, { color: colors.mutedForeground }]}>
                    المباراة القادمة
                  </Text>
                  <Text style={[styles.nextActivityTitle, { color: colors.onSurface }]}>{nextActivity.title}</Text>
                </View>
                <View style={[styles.nextActivityDateBadge, { backgroundColor: sc + "15" }]}>
                  <Text style={[styles.nextActivityDateText, { color: sc }]}>{formatDate(nextActivity.date)}</Text>
                </View>
              </View>
              <View style={[styles.nextActivityCountdownRow, { backgroundColor: sc + "10" }]}>
                <View style={styles.nextActivityMetaItem}>
                  <Ionicons name="timer-outline" size={14} color={sc} />
                  <Text style={[styles.nextActivityCountdownText, { color: sc }]}>
                    بعد {getCountdown(nextActivity.date, nextActivity.time)}
                  </Text>
                </View>
                <View style={styles.nextActivityMetaItem}>
                  <Ionicons name="time-outline" size={13} color={colors.mutedForeground} />
                  <Text style={[styles.nextActivityMetaText, { color: colors.mutedForeground }]}>{nextActivity.time}</Text>
                </View>
              </View>

              <View style={styles.nextActivityMeta}>
                <View style={styles.nextActivityMetaItem}>
                  <Ionicons name="location-outline" size={13} color={colors.mutedForeground} />
                  <Text style={[styles.nextActivityMetaText, { color: colors.mutedForeground }]}>{nextActivity.venue}</Text>
                </View>
                <View style={[styles.nextActivityPlayerPill, { backgroundColor: sc + "15" }]}>
                  <Ionicons name="people-outline" size={12} color={sc} />
                  <Text style={[styles.nextActivityPlayerText, { color: sc }]}>
                    {nextActivity.players.length}/{nextActivity.maxPlayers}
                  </Text>
                </View>
              </View>
            </View>
          </Pressable>
        )}

        <View style={[styles.tabsContainer, neu.raisedSm, { backgroundColor: BG }]}>
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                style={[styles.tabPill, isActive && { backgroundColor: sc }]}
                onPress={() => setActiveTab(tab.key)}
              >
                <Text style={[styles.tabPillText, { color: isActive ? "#fff" : colors.mutedForeground }]}>
                  {tab.label}
                </Text>
                {tab.count !== undefined && tab.count > 0 && (
                  <View style={[styles.tabBadge, { backgroundColor: isActive ? "#ffffff40" : sc + "20" }]}>
                    <Text style={[styles.tabBadgeText, { color: isActive ? "#fff" : sc }]}>{tab.count}</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>

        {activeTab === "members" && (
          <View style={[styles.section, neu.raised, { backgroundColor: BG }]}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>
                الأعضاء ({groupSafe.memberCount})
              </Text>
              {isAdmin && (
                <SportGradientButton
                  label="دعوة أعضاء"
                  gradientStart={theme.cardGradientStart}
                  gradientEnd={theme.cardGradientEnd}
                  onPress={() => setInviteModalVisible(true)}
                  style={{ borderRadius: 20 }}
                />
              )}
            </View>

            {group.members.map((member) => {
              const relColor = reliabilityColor(member.reliability, colors);
              const isCurrentUser = member.id === currentUserId;
              const isGroupAdmin = member.id === group.adminId;
              return (
                <View
                  key={member.id}
                  style={[styles.memberCard, neu.insetSm, { backgroundColor: BG, borderRadius: 16 }]}
                >
                  <View style={[styles.memberAvatar, { backgroundColor: sc + "20" }]}>
                    <Text style={[styles.memberInitial, { color: sc }]}>{member.nickname.charAt(0)}</Text>
                  </View>

                  <View style={styles.memberInfo}>
                    <View style={styles.memberNameRow}>
                      <Text style={[styles.memberName, { color: colors.onSurface }]}>{member.nickname}</Text>
                      {isGroupAdmin && (
                        <View style={[styles.adminBadge, { backgroundColor: colors.warning + "20" }]}>
                          <Ionicons name="star" size={11} color={colors.warning} />
                          <Text style={[styles.adminBadgeText, { color: colors.warning }]}>مدير</Text>
                        </View>
                      )}
                      {isCurrentUser && (
                        <View style={[styles.youBadge, { backgroundColor: sc + "20" }]}>
                          <Text style={[styles.youBadgeText, { color: sc }]}>أنت</Text>
                        </View>
                      )}
                    </View>
                    <View style={[styles.relPill, { backgroundColor: relColor + "18" }]}>
                      <Text style={[styles.relPillText, { color: relColor }]}>
                        {member.reliability !== null ? `${member.reliability}%` : "جديد"}
                      </Text>
                    </View>
                  </View>

                  {isAdmin && !isCurrentUser && !isGroupAdmin && (
                    <Pressable
                      style={[styles.removeBtn, { backgroundColor: colors.destructive + "15" }]}
                      onPress={() => handleRemoveMember(member.id, member.nickname)}
                    >
                      <Ionicons name="person-remove-outline" size={16} color={colors.destructive} />
                    </Pressable>
                  )}
                </View>
              );
            })}

            {group.memberCount > group.members.length && (
              <Text style={[styles.moreMembers, { color: colors.mutedForeground }]}>
                و {group.memberCount - group.members.length} عضو آخر...
              </Text>
            )}
          </View>
        )}

        {activeTab === "matches" && (
          <View style={[styles.section, neu.raised, { backgroundColor: BG }]}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>المباريات</Text>
              {isMember && (
                <Pressable
                  style={[styles.addBtn, { backgroundColor: sc + "18" }]}
                  onPress={() => router.push({ pathname: "/create-match", params: { type: "match", groupId: id } })}
                >
                  <Ionicons name="add-circle-outline" size={15} color={sc} />
                  <Text style={[styles.addBtnText, { color: sc }]}>إضافة مباراة</Text>
                </Pressable>
              )}
            </View>
            {groupMatches.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="football-outline" size={32} color={colors.mutedForeground} />
                <Text style={[styles.emptyStateText, { color: colors.mutedForeground }]}>لا توجد مباريات قادمة</Text>
              </View>
            ) : (
              groupMatches.map((m) => {
                const isFull = m.players.length >= m.maxPlayers;
                return (
                  <View key={m.id} style={styles.groupMatchItem}>
                    <MatchCard
                      match={m}
                      onPress={() => router.push({ pathname: "/match-details", params: { id: m.id } })}
                    />
                    {!m.joinedByCurrentUser ? (
                      <Pressable
                        style={[styles.joinBtn, { backgroundColor: isFull ? colors.surfaceContainer : sc }]}
                        onPress={() => !isFull && handleJoinSession(m.id, m.title)}
                        disabled={isFull}
                      >
                        <Text style={[styles.joinBtnText, { color: isFull ? colors.mutedForeground : "#fff" }]}>
                          {isFull ? "مكتمل" : "انضم"}
                        </Text>
                      </Pressable>
                    ) : (
                      <View style={[styles.joinedPill, { backgroundColor: sc + "18", alignSelf: "flex-end" }]}>
                        <Ionicons name="checkmark-circle" size={14} color={sc} />
                        <Text style={[styles.joinedPillText, { color: sc }]}>مسجل</Text>
                      </View>
                    )}
                  </View>
                );
              })
            )}
          </View>
        )}

        {activeTab !== "chat" && (
          <View style={[styles.section, neu.raised, { backgroundColor: BG }]}>
            <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>نبذة عن المجموعة</Text>
            <Text style={[styles.desc, { color: colors.onSurfaceVariant }]}>{groupSafe.description}</Text>
            <View style={styles.adminRow}>
              <Ionicons name="star" size={14} color={colors.warning} />
              <Text style={[styles.adminText, { color: colors.mutedForeground }]}>يُدار بواسطة {groupSafe.adminName}</Text>
            </View>
          </View>
        )}

        {activeTab === "chat" && (
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            keyboardVerticalOffset={120}
          >
            <View style={[styles.section, neu.raised, { backgroundColor: BG, minHeight: 320 }]}>
              <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>دردشة المجموعة</Text>

              {!isMember ? (
                <View style={styles.chatEmpty}>
                  <Ionicons name="lock-closed-outline" size={36} color={colors.mutedForeground} />
                  <Text style={[styles.chatEmptyText, { color: colors.mutedForeground }]}>
                    انضم للمجموعة للوصول إلى الدردشة
                  </Text>
                </View>
              ) : chatLoading ? (
                <View style={[styles.chatEmpty, { minHeight: 180 }]}>
                  <ActivityIndicator size="small" color={sc} />
                  <Text style={[styles.chatEmptyText, { color: colors.mutedForeground }]}>جاري تحميل الرسائل...</Text>
                </View>
              ) : (
                <>
                  <ScrollView
                    ref={chatScrollRef}
                    style={{ maxHeight: 280 }}
                    contentContainerStyle={{ gap: 10, paddingBottom: 8 }}
                    showsVerticalScrollIndicator={false}
                    onContentSizeChange={() => chatScrollRef.current?.scrollToEnd({ animated: false })}
                  >
                    {chatMessages.length === 0 ? (
                      <View style={styles.chatEmpty}>
                        <Ionicons name="chatbubbles-outline" size={36} color={colors.mutedForeground} />
                        <Text style={[styles.chatEmptyText, { color: colors.mutedForeground }]}>
                          لا توجد رسائل بعد. كن أول من يبدأ المحادثة!
                        </Text>
                      </View>
                    ) : (
                      chatMessages.map((msg) => {
                        const isMe = msg.senderId === currentUserId;
                        return (
                          <View
                            key={msg.id}
                            style={[styles.chatBubbleRow, isMe && styles.chatBubbleRowMe]}
                          >
                            {!isMe && (
                              <View style={[styles.chatAvatar, { backgroundColor: sc + "20" }]}>
                                <Text style={[styles.chatAvatarText, { color: sc }]}>{msg.senderName.charAt(0)}</Text>
                              </View>
                            )}
                            <View style={[
                              styles.chatBubble,
                              isMe ? { backgroundColor: sc, alignItems: "flex-end" } : { backgroundColor: colors.surfaceContainerHigh, alignItems: "flex-start" }
                            ]}>
                              {!isMe && (
                                <Text style={[styles.chatSender, { color: sc }]}>{msg.senderName}</Text>
                              )}
                              <Text style={[styles.chatText, { color: isMe ? "#fff" : colors.onSurface }]}>{msg.text}</Text>
                              <Text style={[styles.chatTime, { color: isMe ? "#ffffff80" : colors.mutedForeground }]}>
                                {msg.time.getHours().toString().padStart(2, "0")}:{msg.time.getMinutes().toString().padStart(2, "0")}
                              </Text>
                            </View>
                          </View>
                        );
                      })
                    )}
                  </ScrollView>
                  <View style={[styles.chatInputRow, { backgroundColor: colors.surfaceContainerHigh }]}>
                    <Pressable
                      style={[styles.chatSendBtn, { backgroundColor: (chatInput.trim() && !chatSending) ? sc : colors.surfaceContainerHigh }]}
                      onPress={handleSendChat}
                      disabled={!chatInput.trim() || chatSending}
                    >
                      {chatSending ? (
                        <ActivityIndicator size="small" color={sc} />
                      ) : (
                        <Ionicons name="send" size={18} color={chatInput.trim() ? "#fff" : colors.mutedForeground} style={{ transform: [{ scaleX: -1 }] }} />
                      )}
                    </Pressable>
                    <TextInput
                      style={[styles.chatInput, { color: colors.onSurface, fontFamily: "Cairo_400Regular" }]}
                      value={chatInput}
                      onChangeText={setChatInput}
                      placeholder="اكتب رسالة..."
                      placeholderTextColor={colors.mutedForeground}
                      textAlign="right"
                      returnKeyType="send"
                      onSubmitEditing={handleSendChat}
                      multiline={false}
                      editable={!chatSending}
                    />
                  </View>
                </>
              )}
            </View>
          </KeyboardAvoidingView>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: botPad + 12, backgroundColor: BG }]}>
        {group.isJoined ? (
          <Pressable
            style={styles.leaveBtn}
            onPress={() => {
              Alert.alert("مغادرة المجموعة", `هل أنت متأكد من مغادرة مجموعة "${group.name}"؟`, [
                { text: "إلغاء", style: "cancel" },
                {
                  text: "مغادرة",
                  style: "destructive",
                  onPress: () => {
                    leaveGroup(group.id);
                    router.back();
                  },
                },
              ]);
            }}
          >
            <Text style={[styles.leaveBtnText, { color: colors.destructive }]}>مغادرة المجموعة</Text>
          </Pressable>
        ) : (
          <SportGradientButton
            label="انضم للمجموعة"
            gradientStart={theme.cardGradientStart}
            gradientEnd={theme.cardGradientEnd}
            onPress={handleJoinGroup}
            style={{ flex: 1 }}
          />
        )}
      </View>

      {toast.visible && (
        <View style={[styles.toast, { backgroundColor: colors.success }]} pointerEvents="none">
          <Text style={styles.toastText}>{toast.message}</Text>
        </View>
      )}

      <Modal
        visible={inviteModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setInviteModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, neu.raised, { backgroundColor: BG }]}>
            <View style={styles.modalHeader}>
              <Pressable onPress={() => setInviteModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.onSurface} />
              </Pressable>
              <Text style={[styles.modalTitle, { color: colors.onSurface }]}>دعوة عضو جديد</Text>
            </View>

            <Pressable
              style={[styles.shareLinkBtn, { backgroundColor: sc + "18", borderColor: sc + "40" }]}
              onPress={() => {
                setInviteModalVisible(false);
                handleShareInviteLink();
              }}
            >
              <Ionicons name="link-outline" size={18} color={sc} />
              <View style={{ flex: 1, alignItems: "flex-end" }}>
                <Text style={[styles.shareLinkBtnText, { color: sc }]}>مشاركة رابط دعوة</Text>
                <Text style={[styles.shareLinkBtnSub, { color: colors.mutedForeground }]}>صالح 7 أيام</Text>
              </View>
              <Ionicons name="share-outline" size={16} color={sc} />
            </Pressable>

            <View style={[styles.modalDivider, { backgroundColor: colors.surfaceContainerHigh }]}>
              <Text style={[styles.modalDividerText, { color: colors.mutedForeground }]}>أو دعوة مباشرة</Text>
            </View>

            {invitablePlayers.length === 0 ? (
              <View style={styles.modalEmpty}>
                <Ionicons name="people-outline" size={40} color={colors.mutedForeground} />
                <Text style={[styles.modalEmptyText, { color: colors.mutedForeground }]}>
                  لا يوجد لاعبون متاحون للدعوة
                </Text>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false} style={styles.modalList}>
                {invitablePlayers.map((player) => {
                  const relColor = reliabilityColor(player.reliability, colors);
                  return (
                    <View
                      key={player.id}
                      style={[styles.invitePlayerRow, neu.insetSm, { backgroundColor: BG, borderRadius: 14, marginBottom: 10 }]}
                    >
                      <View style={[styles.inviteAvatar, { backgroundColor: sc + "20" }]}>
                        <Text style={[styles.memberInitial, { color: sc }]}>{player.nickname.charAt(0)}</Text>
                      </View>
                      <View style={styles.invitePlayerInfo}>
                        <Text style={[styles.invitePlayerName, { color: colors.onSurface }]}>{player.nickname}</Text>
                        <View style={[styles.relPill, { backgroundColor: relColor + "20" }]}>
                          <Text style={[styles.relPillText, { color: relColor }]}>
                            {player.reliability !== null ? `${player.reliability}%` : "جديد"}
                          </Text>
                        </View>
                      </View>
                      <Pressable
                        style={[styles.inviteActionBtn, { backgroundColor: sc }]}
                        onPress={() => {
                          inviteMemberToGroup(group.id, player);
                          setInviteModalVisible(false);
                          showToast(`تمت دعوة ${player.nickname} بنجاح ✓`);
                        }}
                      >
                        <Text style={styles.inviteActionBtnText}>دعوة</Text>
                      </Pressable>
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  hero: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 10,
    alignItems: "center",
  },
  heroHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  },
  heroHeaderActions: { flexDirection: "row", gap: 8, alignItems: "center" },
  backBtn: { padding: 4 },
  pillActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 50,
  },
  pillActionBtnText: { fontSize: 13, fontFamily: "Cairo_700Bold", color: "#fff" },

  groupIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  groupName: {
    fontSize: 24,
    fontFamily: "Cairo_700Bold",
    color: "#fff",
    textAlign: "center",
    lineHeight: 32,
  },
  heroBadgesRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
    justifyContent: "center",
    marginTop: 2,
  },
  heroPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 50,
  },
  heroPillText: { fontSize: 12, fontFamily: "Cairo_600SemiBold", color: "#fff" },

  scroll: { paddingHorizontal: 16, gap: 14, paddingTop: 16 },

  nextActivityCard: {
    borderRadius: 20,
    overflow: "hidden",
    flexDirection: "row",
  },
  nextActivityAccent: {
    width: 5,
    borderTopStartRadius: 0,
    borderBottomStartRadius: 0,
  },
  nextActivityContent: {
    flex: 1,
    padding: 14,
    gap: 10,
  },
  nextActivityTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  nextActivityIconBox: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  nextActivityInfo: { flex: 1, alignItems: "flex-end", gap: 2 },
  nextActivityLabel: { fontSize: 11, fontFamily: "Cairo_400Regular" },
  nextActivityTitle: { fontSize: 16, fontFamily: "Cairo_700Bold", textAlign: "right" },
  nextActivityDateBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 50,
  },
  nextActivityDateText: { fontSize: 12, fontFamily: "Cairo_700Bold" },
  nextActivityMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    justifyContent: "flex-end",
  },
  nextActivityMetaItem: { flexDirection: "row", alignItems: "center", gap: 3 },
  nextActivityMetaText: { fontSize: 12, fontFamily: "Cairo_400Regular" },
  nextActivityPlayerPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 50,
  },
  nextActivityPlayerText: { fontSize: 12, fontFamily: "Cairo_700Bold" },
  nextActivityCountdownRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  nextActivityCountdownText: { fontSize: 13, fontFamily: "Cairo_700Bold" },

  tabsContainer: {
    flexDirection: "row",
    borderRadius: 50,
    padding: 4,
    gap: 0,
  },
  tabPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 50,
  },
  tabPillText: { fontSize: 13, fontFamily: "Cairo_700Bold" },
  tabBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 50,
    minWidth: 18,
    alignItems: "center",
  },
  tabBadgeText: { fontSize: 10, fontFamily: "Cairo_700Bold" },

  section: { borderRadius: 22, padding: 16, gap: 12 },
  sectionTitle: { fontSize: 16, fontFamily: "Cairo_700Bold", textAlign: "right" },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  memberCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
  },
  memberAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  memberInitial: { fontSize: 18, fontFamily: "Cairo_700Bold" },
  memberInfo: { flex: 1, alignItems: "flex-end", gap: 4 },
  memberNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  memberName: { fontSize: 15, fontFamily: "Cairo_600SemiBold" },
  adminBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 50,
  },
  adminBadgeText: { fontSize: 10, fontFamily: "Cairo_700Bold" },
  youBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 50,
  },
  youBadgeText: { fontSize: 10, fontFamily: "Cairo_700Bold" },
  relPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 50,
  },
  relPillText: { fontSize: 11, fontFamily: "Cairo_700Bold" },
  removeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  moreMembers: { fontSize: 13, fontFamily: "Cairo_400Regular", textAlign: "center" },

  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 50,
  },
  addBtnText: { fontSize: 13, fontFamily: "Cairo_700Bold" },

  emptyState: { alignItems: "center", gap: 10, paddingVertical: 24 },
  emptyStateText: { fontSize: 13, fontFamily: "Cairo_400Regular" },

  groupMatchItem: {
    gap: 8,
    marginBottom: 4,
  },
  activityCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
  },
  activityIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  activityInfo: { flex: 1, alignItems: "flex-end", gap: 3 },
  activityTitle: { fontSize: 14, fontFamily: "Cairo_700Bold", textAlign: "right" },
  activityMeta: { fontSize: 12, fontFamily: "Cairo_400Regular", textAlign: "right" },
  activityActions: { alignItems: "center", gap: 6 },
  playerCountPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 50,
  },
  playerCountText: { fontSize: 12, fontFamily: "Cairo_700Bold" },
  joinBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 50,
  },
  joinBtnText: { fontSize: 13, fontFamily: "Cairo_700Bold" },
  joinedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 50,
  },
  joinedPillText: { fontSize: 11, fontFamily: "Cairo_700Bold" },

  desc: {
    fontSize: 14,
    fontFamily: "Cairo_400Regular",
    textAlign: "right",
    lineHeight: 22,
  },
  adminRow: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  adminText: { fontSize: 13, fontFamily: "Cairo_400Regular" },

  footer: { paddingHorizontal: 16, paddingTop: 10 },
  leaveBtn: {
    paddingVertical: 16,
    alignItems: "center",
  },
  leaveBtnText: { fontSize: 15, fontFamily: "Cairo_600SemiBold" },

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

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(33, 37, 41, 0.6)",
    justifyContent: "flex-end",
  },
  modalCard: {
    borderTopStartRadius: 24,
    borderTopEndRadius: 24,
    padding: 20,
    maxHeight: "70%",
    gap: 16,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  modalTitle: { fontSize: 18, fontFamily: "Cairo_700Bold" },
  modalEmpty: { alignItems: "center", gap: 12, paddingVertical: 40 },
  modalEmptyText: { fontSize: 14, fontFamily: "Cairo_400Regular" },
  modalList: { maxHeight: 400 },
  invitePlayerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 10,
  },
  inviteAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  invitePlayerInfo: { flex: 1, alignItems: "flex-end", gap: 4 },
  invitePlayerName: { fontSize: 15, fontFamily: "Cairo_600SemiBold" },
  inviteActionBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 50,
  },
  inviteActionBtnText: { fontSize: 13, fontFamily: "Cairo_700Bold", color: "#fff" },

  shareLinkBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  shareLinkBtnText: { fontSize: 15, fontFamily: "Cairo_700Bold" },
  shareLinkBtnSub: { fontSize: 11, fontFamily: "Cairo_400Regular" },
  modalDivider: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    justifyContent: "center",
  },
  modalDividerText: { fontSize: 12, fontFamily: "Cairo_400Regular" },

  chatEmpty: { alignItems: "center", gap: 12, paddingVertical: 32 },
  chatEmptyText: { fontSize: 13, fontFamily: "Cairo_400Regular", textAlign: "center", lineHeight: 22, maxWidth: "80%" },
  chatBubbleRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  chatBubbleRowMe: { flexDirection: "row-reverse" },
  chatAvatar: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  chatAvatarText: { fontSize: 14, fontFamily: "Cairo_700Bold" },
  chatBubble: { maxWidth: "75%", borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, gap: 3 },
  chatSender: { fontSize: 11, fontFamily: "Cairo_700Bold" },
  chatText: { fontSize: 14, fontFamily: "Cairo_400Regular", lineHeight: 20, textAlign: "right" },
  chatTime: { fontSize: 10, fontFamily: "Cairo_400Regular" },
  chatInputRow: { flexDirection: "row", alignItems: "center", borderRadius: 28, paddingHorizontal: 8, paddingVertical: 6, gap: 8, marginTop: 8 },
  chatInput: { flex: 1, fontSize: 14, paddingHorizontal: 12, paddingVertical: 8 },
  chatSendBtn: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
});
