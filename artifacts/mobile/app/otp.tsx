import { useApp, RatingType } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { neu, BG } from "@/constants/neu";
import { api, saveToken } from "@/services/api";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const COUNTDOWN_SECONDS = 60;

function OtpDigitBox({
  digit,
  refObj,
  onChangeText,
  onKeyPress,
  onFocus,
  onBlur,
  hasError,
  isFocused,
  loading,
  primaryColor,
  destructiveColor,
  textFallbackColor,
}: {
  digit: string;
  refObj: React.RefObject<TextInput | null>;
  onChangeText: (v: string) => void;
  onKeyPress: (e: { nativeEvent: { key: string } }) => void;
  onFocus: () => void;
  onBlur: () => void;
  hasError: boolean;
  isFocused: boolean;
  loading: boolean;
  primaryColor: string;
  destructiveColor: string;
  textFallbackColor: string;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (digit) {
      Animated.sequence([
        Animated.spring(scale, { toValue: 1.15, tension: 200, friction: 8, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, tension: 200, friction: 8, useNativeDriver: true }),
      ]).start();
    }
  }, [digit]);

  const bottomBorderColor = hasError ? destructiveColor : isFocused ? primaryColor : "rgba(138,135,120,0.25)";
  const bottomBorderWidth = isFocused || hasError ? 2 : 1;
  const textColor = hasError ? destructiveColor : digit ? primaryColor : textFallbackColor;

  return (
    <Animated.View
      style={[
        styles.otpWrap,
        digit || isFocused ? neu.inset : neu.raised,
        {
          backgroundColor: BG,
          borderBottomColor: bottomBorderColor,
          borderBottomWidth: bottomBorderWidth,
          transform: [{ scale }],
        },
      ]}
    >
      <TextInput
        ref={refObj}
        style={[styles.otpBox, { color: textColor }]}
        value={digit}
        onChangeText={onChangeText}
        onKeyPress={onKeyPress}
        onFocus={onFocus}
        onBlur={onBlur}
        keyboardType="numeric"
        maxLength={1}
        textAlign="center"
        selectionColor={primaryColor}
        editable={!loading}
      />
    </Animated.View>
  );
}

export default function OtpScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { phone } = useLocalSearchParams<{ phone?: string }>();
  const { completeOnboarding, refreshProfile } = useApp();
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [focusedIdx, setFocusedIdx] = useState(-1);
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const refs = [useRef<TextInput>(null), useRef<TextInput>(null), useRef<TextInput>(null), useRef<TextInput>(null)];

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const displayPhone = phone
    ? phone.startsWith("+966")
      ? `+966 ${phone.substring(4)}`
      : `+966 ${phone}`
    : "+966";
  const otpValue = otp.join("");
  const isComplete = otpValue.length === 4;

  const timerProgress = useRef(new Animated.Value(1)).current;
  const timerAnimation = useRef<Animated.CompositeAnimation | null>(null);

  function startTimer() {
    timerAnimation.current?.stop();
    timerProgress.setValue(1);
    timerAnimation.current = Animated.timing(timerProgress, {
      toValue: 0,
      duration: COUNTDOWN_SECONDS * 1000,
      useNativeDriver: false,
    });
    timerAnimation.current.start();
  }

  useEffect(() => {
    startTimer();
    const focusTimeout = setTimeout(() => refs[0].current?.focus(), 300);
    return () => clearTimeout(focusTimeout);
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [countdown]);

  const autoVerifyRef = useRef(false);
  const verifyInFlightRef = useRef(false);

  function handleChange(val: string, idx: number) {
    const digits = val.replace(/[^0-9]/g, "");

    if (digits.length >= 4 && idx === 0) {
      const pasted = digits.slice(0, 4).split("");
      const newOtp = [pasted[0] ?? "", pasted[1] ?? "", pasted[2] ?? "", pasted[3] ?? ""];
      setOtp(newOtp);
      setError("");
      refs[3].current?.focus();
      if (newOtp.join("").length === 4) {
        autoVerifyRef.current = true;
      }
      return;
    }

    const newOtp = [...otp];
    newOtp[idx] = digits.slice(-1);
    setOtp(newOtp);
    setError("");
    if (digits && idx < 3) {
      refs[idx + 1].current?.focus();
    }
    if (newOtp.join("").length === 4) {
      autoVerifyRef.current = true;
    }
  }

  useEffect(() => {
    if (autoVerifyRef.current && otp.join("").length === 4 && !loading) {
      autoVerifyRef.current = false;
      handleVerify();
    }
  }, [otp]);

  function handleKeyPress(e: { nativeEvent: { key: string } }, idx: number) {
    if (e.nativeEvent.key === "Backspace" && !otp[idx] && idx > 0) {
      refs[idx - 1].current?.focus();
    }
  }

  async function handleVerify() {
    if (!isComplete || loading || verifyInFlightRef.current) return;
    verifyInFlightRef.current = true;
    setLoading(true);
    setError("");
    try {
      const result = await api.verifyOtp(phone ?? "", otpValue);
      if (result.success && result.token) {
        await saveToken(result.token, result.userId);
        if (result.isNewUser) {
          router.push("/profile-setup");
        } else {
          try {
            const profileRes = await api.getProfile();
            const u = profileRes.user;
            const validSports = (u.sports ?? []).filter(
              (s): s is "football" | "padel" | "tennis" =>
                ["football", "padel", "tennis"].includes(s)
            );
            const validBadges = (u.badges ?? []).filter(
              (b): b is RatingType => ["artist", "rock", "bolt"].includes(b)
            );
            await completeOnboarding({
              id: u.id,
              nickname: u.name ?? "مستخدم",
              phone: u.phone,
              avatarUri: u.avatarUrl ?? null,
              sports: validSports,
              sportProfiles: {},
              matchesPlayed: u.matchesPlayed,
              reliability: u.reliability,
              badges: validBadges,
              rating: u.rating ?? { artist: 0, rock: 0, bolt: 0 },
            });
            refreshProfile().catch(() => {});
          } catch {
            await completeOnboarding({
              id: result.userId ?? "user",
              nickname: "مستخدم",
              sports: [],
              sportProfiles: {},
              matchesPlayed: 0,
              reliability: null,
              badges: [],
              rating: { artist: 0, rock: 0, bolt: 0 },
            });
          }
          router.replace("/(tabs)");
        }
      } else {
        setError("الرمز غير صحيح. حاول مرة أخرى.");
        setOtp(["", "", "", ""]);
        setTimeout(() => refs[0].current?.focus(), 50);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "تعذّر التحقق من الرمز";
      setError(msg);
      setOtp(["", "", "", ""]);
      setTimeout(() => refs[0].current?.focus(), 50);
    } finally {
      setLoading(false);
      verifyInFlightRef.current = false;
    }
  }

  async function handleResend() {
    if (resending || !phone) return;
    setResending(true);
    setError("");
    try {
      await api.requestOtp(phone);
      setCountdown(COUNTDOWN_SECONDS);
      setOtp(["", "", "", ""]);
      startTimer();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "تعذّر إعادة الإرسال";
      setError(msg);
    } finally {
      setResending(false);
    }
  }

  const timerBarWidth = timerProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: "transparent" }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={[styles.inner, { paddingTop: topPad + 20, paddingBottom: botPad + 24 }]}>
        <Pressable onPress={() => router.back()} style={[styles.backBtn, neu.raisedSm, { backgroundColor: BG }]}>
          <Text style={[styles.backBtnText, { color: colors.onSurface }]}>‹</Text>
        </Pressable>

        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.onSurface }]}>رمز التحقق</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            أدخل الرمز المرسل إلى
          </Text>
          <Text style={[styles.phoneHint, { color: colors.primary }]}>{displayPhone}</Text>
        </View>

        <View style={styles.otpRow}>
          {otp.map((digit, i) => (
            <OtpDigitBox
              key={i}
              digit={digit}
              refObj={refs[i]}
              onChangeText={(v) => handleChange(v, i)}
              onKeyPress={(e) => handleKeyPress(e, i)}
              onFocus={() => setFocusedIdx(i)}
              onBlur={() => setFocusedIdx(-1)}
              hasError={!!error}
              isFocused={focusedIdx === i}
              loading={loading}
              primaryColor={colors.primary}
              destructiveColor={colors.destructive}
              textFallbackColor={colors.onSurface}
            />
          ))}
        </View>

        {!!error && !loading && (
          <View style={[styles.errorBox, { backgroundColor: colors.destructive + "15", borderRadius: 12 }]}>
            <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
          </View>
        )}

        <Pressable
          style={[
            styles.verifyBtnWrapper,
            isComplete && !loading ? neu.raisedLg : neu.inset,
          ]}
          onPress={handleVerify}
          disabled={!isComplete || loading}
        >
          {isComplete && !loading ? (
            <LinearGradient
              colors={[colors.primary, colors.primaryContainer]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.verifyBtn}
            >
              <Text style={[styles.verifyBtnText, { color: "#fff" }]}>
                تحقق من الرمز
              </Text>
            </LinearGradient>
          ) : (
            <View style={[styles.verifyBtn, { backgroundColor: BG }]}>
              {loading ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text style={[styles.verifyBtnText, { color: colors.mutedForeground }]}>
                  تحقق من الرمز
                </Text>
              )}
            </View>
          )}
        </Pressable>

        <View style={styles.timerSection}>
          {countdown > 0 ? (
            <>
              <View style={[styles.timerBar, neu.inset, { backgroundColor: BG }]}>
                <Animated.View
                  style={[styles.timerFill, { width: timerBarWidth, backgroundColor: colors.primary }]}
                />
              </View>
              <Text style={[styles.timerText, { color: colors.mutedForeground }]}>
                إعادة الإرسال بعد {countdown} ثانية
              </Text>
            </>
          ) : (
            <Pressable
              style={[styles.resendBtn, neu.raisedSm, { backgroundColor: BG }]}
              onPress={handleResend}
              disabled={resending}
            >
              {resending ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text style={[styles.resendLink, { color: colors.primary }]}>إعادة إرسال الرمز</Text>
              )}
            </Pressable>
          )}
        </View>

        <Pressable style={[styles.changePhone, neu.raisedSm, { backgroundColor: BG }]} onPress={() => router.back()}>
          <Text style={[styles.changePhoneText, { color: colors.padel }]}>تغيير رقم الجوال</Text>
        </Pressable>

        {__DEV__ && (
          <Pressable
            style={[styles.devBtn, { backgroundColor: "#FFD60030" }]}
            onPress={() => {
              setOtp(["1", "2", "3", "4"]);
              setError("");
            }}
          >
            <Text style={[styles.devBtnText, { color: "#B8860B" }]}>⚡ Dev: ملء 1234 تلقائياً</Text>
          </Pressable>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1, paddingHorizontal: 24, gap: 28, alignItems: "center" },
  backBtn: {
    alignSelf: "flex-end", width: 42, height: 42, borderRadius: 21,
    alignItems: "center", justifyContent: "center",
  },
  backBtnText: { fontSize: 28, lineHeight: 38, fontFamily: "Cairo_700Bold" },
  header: { alignItems: "center", gap: 6, width: "100%" },
  title: { fontSize: 28, fontFamily: "Cairo_700Bold", textAlign: "center" },
  subtitle: { fontSize: 14, fontFamily: "Cairo_400Regular", textAlign: "center" },
  phoneHint: { fontSize: 16, fontFamily: "Cairo_700Bold", textAlign: "center" },
  otpRow: { flexDirection: "row", gap: 14, justifyContent: "center" },
  otpWrap: { width: 68, height: 68, borderRadius: 20, backgroundColor: BG, alignItems: "center", justifyContent: "center" },
  otpBox: { width: 68, height: 68, fontSize: 28, fontFamily: "Cairo_700Bold", textAlign: "center" },
  errorBox: { paddingHorizontal: 16, paddingVertical: 10, alignItems: "center", width: "100%" },
  errorText: { fontSize: 14, fontFamily: "Cairo_600SemiBold", textAlign: "center" },
  verifyBtnWrapper: {
    width: "100%", borderRadius: 50, overflow: "hidden",
  },
  verifyBtn: {
    width: "100%", paddingVertical: 16, borderRadius: 50,
    alignItems: "center", justifyContent: "center",
  },
  verifyBtnText: { fontSize: 17, fontFamily: "Cairo_700Bold" },
  timerSection: { alignItems: "center", gap: 10, width: "100%" },
  timerBar: {
    width: "100%", height: 6, borderRadius: 3, overflow: "hidden",
  },
  timerFill: { height: 6, borderRadius: 3 },
  timerText: { fontSize: 13, fontFamily: "Cairo_400Regular" },
  resendBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 50 },
  resendLink: { fontSize: 14, fontFamily: "Cairo_700Bold" },
  changePhone: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 50 },
  changePhoneText: { fontSize: 14, fontFamily: "Cairo_600SemiBold" },
  devBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 50 },
  devBtnText: { fontSize: 13, fontFamily: "Cairo_700Bold" },
});
