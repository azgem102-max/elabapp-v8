import {
  Cairo_400Regular,
  Cairo_600SemiBold,
  Cairo_700Bold,
  Cairo_900Black,
  useFonts,
} from "@expo-google-fonts/cairo";
import { Feather, Ionicons } from "@expo/vector-icons";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { router, Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useCallback, useEffect, useRef } from "react";
import { I18nManager, NativeModules, Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { GlassBackground } from "@/components/glass/GlassBackground";
import { AppProvider, useApp, setQueryClientRef } from "@/context/AppContext";
import { SportFilterProvider } from "@/context/SportFilterContext";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { api } from "@/services/api";

// Force Arabic RTL layout for all platforms
I18nManager.allowRTL(true);
if (!I18nManager.isRTL) {
  I18nManager.forceRTL(true);
  // On Android, the RTL direction change only takes effect after a reload
  if (Platform.OS === "android") {
    NativeModules.DevSettings?.reload?.();
  }
}

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();
setQueryClientRef(queryClient);

function navigateFromNotification(data: Record<string, unknown>) {
  const relatedId = typeof data["relatedId"] === "string" ? data["relatedId"] : undefined;
  const type = typeof data["type"] === "string" ? data["type"] : undefined;

  if (!relatedId) return;

  if (type === "group") {
    router.push({ pathname: "/group-detail", params: { id: relatedId } });
  } else {
    router.push({ pathname: "/match-details", params: { id: relatedId } });
  }
}

function PushNotificationManager() {
  const { user } = useApp();
  const responseListenerRef = useRef<{ remove: () => void } | null>(null);

  const registerToken = useCallback(async (token: string) => {
    try {
      await api.registerPushToken(token);
    } catch {
    }
  }, []);
  usePushNotifications(!!user, registerToken);

  useEffect(() => {
    if (Platform.OS === "web") return;

    async function setupNotificationResponseListener() {
      try {
        const Notifications = await import("expo-notifications");

        const lastResponse = await Notifications.getLastNotificationResponseAsync();
        if (lastResponse) {
          const data = lastResponse.notification.request.content.data as Record<string, unknown>;
          navigateFromNotification(data);
        }

        responseListenerRef.current = Notifications.addNotificationResponseReceivedListener((response) => {
          const data = response.notification.request.content.data as Record<string, unknown>;
          navigateFromNotification(data);
        });
      } catch {
      }
    }

    setupNotificationResponseListener();

    return () => {
      responseListenerRef.current?.remove();
    };
  }, []);

  return null;
}

function RootLayoutNav() {
  return (
    <GlassBackground>
      <PushNotificationManager />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "transparent" },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="phone" />
        <Stack.Screen name="otp" />
        <Stack.Screen name="profile-setup" />
        <Stack.Screen name="position-selector" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="create-match" />
        <Stack.Screen name="match-details" />
        <Stack.Screen name="manage-match" />
        <Stack.Screen name="edit-match" />
        <Stack.Screen name="post-match-rating" />
        <Stack.Screen name="group-detail" />
        <Stack.Screen name="create-group" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="invite/[token]" />
      </Stack>
    </GlassBackground>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Cairo_400Regular,
    Cairo_600SemiBold,
    Cairo_700Bold,
    Cairo_900Black,
    ...Ionicons.font,
    ...Feather.font,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
              <AppProvider>
                <SportFilterProvider>
                  <RootLayoutNav />
                </SportFilterProvider>
              </AppProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
