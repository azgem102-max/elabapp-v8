import { useColors } from "@/hooks/useColors";
import { neu, BG } from "@/constants/neu";
import { api } from "@/services/api";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  I18nManager,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function PhoneScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [phone, setPhone] = useState("");
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const cleanPhone = phone.replace(/\s/g, "");
  const saudiRegex = /^05\d{8}$/;
  const isValid = saudiRegex.test(cleanPhone);

  function formatPhoneE164(local: string): string {
    const digits = local.replace(/\s/g, "");
    return `+966${digits.substring(1)}`;
  }

  function getValidationHint(): string {
    if (!cleanPhone) return "";
    if (!cleanPhone.startsWith("05")) return "يجب أن يبدأ الرقم بـ 05";
    if (cleanPhone.length < 10) return `أدخل ${10 - cleanPhone.length} أرقام إضافية`;
    if (cleanPhone.length > 10) return "الرقم طويل جداً";
    return "";
  }

  const validationHint = getValidationHint();

  async function handleSend() {
    if (!isValid || loading) return;
    setLoading(true);
    setError("");
    try {
      const formatted = formatPhoneE164(cleanPhone);
      await api.requestOtp(formatted);
      router.push({ pathname: "/otp", params: { phone: formatted } });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "تعذّر الاتصال بالخادم. تحقق من اتصالك بالإنترنت.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: "transparent" }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={[styles.inner, { paddingTop: topPad + 20, paddingBottom: botPad + 24 }]}>
        <Pressable onPress={() => router.back()} style={[styles.backBtn, neu.raisedSm]}>
          <Ionicons name={I18nManager.isRTL ? "chevron-forward" : "chevron-back"} size={22} color={colors.onSurface} />
        </Pressable>

        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.onSurface }]}>رقم الجوال</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            سنرسل لك رمز التحقق على هذا الرقم
          </Text>
        </View>

        <View style={[styles.inputRow, focused ? neu.inset : neu.raised, { backgroundColor: BG }]}>
          <TextInput
            style={[styles.input, { color: colors.onSurface, fontFamily: "Cairo_600SemiBold" }]}
            value={phone}
            onChangeText={(t) => {
              let cleaned = t.replace(/[^0-9\s+]/g, "");
              cleaned = cleaned.replace(/^\+966\s*/, "0");
              cleaned = cleaned.replace(/^966/, "0");
              cleaned = cleaned.replace(/[^0-9\s]/g, "");
              setPhone(cleaned);
              setError("");
            }}
            placeholder="05X XXX XXXX"
            placeholderTextColor={colors.mutedForeground}
            keyboardType="phone-pad"
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            maxLength={12}
            textAlign="right"
            editable={!loading}
          />
          <View style={[styles.prefixBox, neu.insetSm]}>
            <Text style={[styles.prefixText, { color: colors.onSurface }]}>🇸🇦 +966</Text>
          </View>
        </View>

        <View style={styles.note}>
          <Ionicons name="information-circle-outline" size={16} color={colors.mutedForeground} />
          <Text style={[styles.noteText, { color: colors.mutedForeground }]}>
            أدخل رقم الجوال بدون رمز الدولة (مثال: 0512345678)
          </Text>
        </View>

        {!!validationHint && !error && cleanPhone.length > 0 && (
          <View style={[styles.errorBox, { backgroundColor: colors.warning + "15", borderRadius: 12 }]}>
            <Ionicons name="alert-circle-outline" size={16} color={colors.warning} />
            <Text style={[styles.errorText, { color: colors.warning }]}>{validationHint}</Text>
          </View>
        )}

        {!!error && (
          <View style={[styles.errorBox, { backgroundColor: colors.destructive + "15", borderRadius: 12 }]}>
            <Ionicons name="cloud-offline-outline" size={16} color={colors.destructive} />
            <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
          </View>
        )}

        <Pressable
          style={({ pressed }) => [
            styles.btn,
            pressed || !isValid || loading ? neu.inset : neu.raisedLg,
            { backgroundColor: BG },
          ]}
          onPress={handleSend}
          disabled={!isValid || loading}
        >
          <Text style={[styles.btnText, { color: isValid && !loading ? colors.primary : colors.mutedForeground }]}>
            {loading ? "جاري الإرسال..." : "إرسال الرمز"}
          </Text>
          {loading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : isValid ? (
            <LinearGradient
              colors={[colors.primary, colors.primaryContainer]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.btnArrow}
            >
              <Ionicons name="arrow-back-outline" size={18} color="#fff" />
            </LinearGradient>
          ) : null}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1, paddingHorizontal: 24, gap: 24 },
  backBtn: {
    alignSelf: "flex-end", width: 42, height: 42, borderRadius: 21,
    backgroundColor: BG, alignItems: "center", justifyContent: "center",
  },
  header: { gap: 6, alignItems: "flex-end" },
  title: { fontSize: 28, fontFamily: "Cairo_700Bold", textAlign: "right" },
  subtitle: { fontSize: 14, fontFamily: "Cairo_400Regular", textAlign: "right" },
  inputRow: {
    flexDirection: "row", alignItems: "center",
    borderRadius: 20, overflow: "hidden",
  },
  input: { flex: 1, fontSize: 18, paddingVertical: 16, paddingHorizontal: 16, textAlign: "right" },
  prefixBox: { paddingHorizontal: 14, paddingVertical: 16, margin: 4, borderRadius: 14, backgroundColor: BG },
  prefixText: { fontSize: 14, fontFamily: "Cairo_600SemiBold" },
  note: { flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "flex-end" },
  noteText: { fontSize: 12, fontFamily: "Cairo_400Regular", textAlign: "right" },
  errorBox: { flexDirection: "row", gap: 8, alignItems: "center", padding: 12 },
  errorText: { flex: 1, fontSize: 13, fontFamily: "Cairo_600SemiBold", textAlign: "right" },
  btn: {
    paddingVertical: 14, paddingHorizontal: 20,
    borderRadius: 50, backgroundColor: BG,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    marginTop: 8,
  },
  btnText: { fontSize: 17, fontFamily: "Cairo_700Bold" },
  btnArrow: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", overflow: "hidden" },
});
