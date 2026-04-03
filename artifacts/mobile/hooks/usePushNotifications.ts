import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import Constants, { ExecutionEnvironment } from "expo-constants";

function isExpoGoEnvironment(): boolean {
  return (
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient ||
    Constants.appOwnership === "expo"
  );
}

export function usePushNotifications(isLoggedIn: boolean, registerToken: (token: string) => Promise<void>) {
  const registered = useRef(false);

  useEffect(() => {
    if (!isLoggedIn || Platform.OS === "web" || registered.current) return;
    if (isExpoGoEnvironment()) return;

    async function setupPush() {
      try {
        const Notifications = await import("expo-notifications");

        Notifications.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowAlert: true,
            shouldPlaySound: true,
            shouldSetBadge: true,
            shouldShowBanner: true,
            shouldShowList: true,
          }),
        });

        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== "granted") {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }

        if (finalStatus !== "granted") return;

        const tokenData = await Notifications.getExpoPushTokenAsync();
        const token = tokenData.data;

        await registerToken(token);
        registered.current = true;
      } catch {
      }
    }

    setupPush();
  }, [isLoggedIn, registerToken]);
}
