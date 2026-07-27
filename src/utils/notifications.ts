import AsyncStorage from '@react-native-async-storage/async-storage';

// expo-notifications push tokens are NOT supported in Expo Go SDK 53+
// We use only local scheduling which still works fine in Expo Go
let Notifications: any = null;
try {
  Notifications = require('expo-notifications');
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
} catch (_) {
  // Silently fail if notifications module unavailable
}

const HYDRATION_KEY = 'hydration_notif_date';
const HYDRATION_TIMES = [
  { hour: 10, minute: 0 },
  { hour: 15, minute: 30 },
];

export async function requestNotificationPermissions(): Promise<boolean> {
  if (!Notifications) return false;
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

export async function scheduleHydrationReminders(): Promise<void> {
  if (!Notifications) return;
  try {
    const today = new Date().toDateString();
    const lastScheduled = await AsyncStorage.getItem(HYDRATION_KEY);
    if (lastScheduled === today) return;

    await Notifications.cancelAllScheduledNotificationsAsync();

    for (const time of HYDRATION_TIMES) {
      const trigger = new Date();
      trigger.setHours(time.hour, time.minute, 0, 0);
      if (trigger <= new Date()) continue;

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Hydration Check',
          body: 'Drink a glass of water. Your body will thank you.',
          sound: false,
        },
        trigger: { type: 'date', date: trigger } as any,
      });
    }

    await AsyncStorage.setItem(HYDRATION_KEY, today);
  } catch {
    // Silently fail — notifications are non-critical
  }
}
