// Push notifications: permission, Expo push token, registration with the API, tap routing.
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { api } from './client';

let currentPushToken: string | null = null;
export const getPushToken = () => currentPushToken;

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
} catch {
  // Not available in this environment (e.g. web).
}

function projectId(): string | undefined {
  return (Constants.expoConfig?.extra as any)?.eas?.projectId ?? (Constants as any).easConfig?.projectId ?? undefined;
}

/**
 * Ask for permission and send this device's Expo push token to the API.
 * Never throws: push is optional (simulators, web, Expo Go without an EAS projectId).
 */
export async function registerForPush(): Promise<string | null> {
  try {
    if (Platform.OS === 'web' || !Device.isDevice) return null;
    // Expo Go on Android has no remote push since SDK 53: use a development build.
    if (Platform.OS === 'android' && Constants.executionEnvironment === 'storeClient') return null;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Match updates',
        importance: Notifications.AndroidImportance.HIGH,
        lightColor: '#fdcc04',
      });
    }
    const existing = await Notifications.getPermissionsAsync();
    let granted = existing.granted;
    if (!granted && existing.canAskAgain) granted = (await Notifications.requestPermissionsAsync()).granted;
    if (!granted) return null;
    const id = projectId();
    if (!id) {
      console.info('Push notifications are off: set expo.extra.eas.projectId (run `eas init`).');
      return null;
    }
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId: id });
    currentPushToken = data;
    await api.post('/auth/push-token', { token: data });
    return data;
  } catch (e: any) {
    console.info('Push registration skipped:', e?.message || e);
    return null;
  }
}

export function clearPushToken() {
  currentPushToken = null;
}

/** Route for a notification's data payload ({ matchId, teamId }). */
export function routeForData(data: any): string | null {
  if (!data) return null;
  if (data.matchId) return `/match/${data.matchId}`;
  if (data.teamId) return `/team/${data.teamId}`;
  return '/notifications';
}

/** Navigate when the user taps a push notification (also the one that opened the app). */
export function listenForTaps(navigate: (href: string) => void): () => void {
  if (Platform.OS === 'web') return () => {};
  try {
    const handle = (r: Notifications.NotificationResponse | null) => {
      const href = routeForData(r?.notification.request.content.data);
      if (href) navigate(href);
    };
    Notifications.getLastNotificationResponseAsync().then(handle).catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(handle);
    return () => sub.remove();
  } catch {
    return () => {};
  }
}
