// Everything that touches the phone: storage, notifications, phone calls.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';
import { AppState, freshState } from './domain/model';
import { planReminders } from './domain/schedule';
import { makeT } from './i18n';

const KEY = 'omm-state-v1';

export async function loadState(): Promise<AppState> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) return { ...freshState(), ...JSON.parse(raw) };
  } catch {}
  return freshState();
}

export async function saveState(s: AppState) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
}

const notificationsSupported = Platform.OS !== 'web';

export function setupNotificationHandler() {
  if (!notificationsSupported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync('reminders', {
      name: 'Medicine reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    }).catch(() => {});
  }
}

export type PermissionState = 'granted' | 'denied' | 'undetermined' | 'unsupported';

export async function getNotificationPermission(): Promise<PermissionState> {
  if (!notificationsSupported) return 'unsupported';
  const p = await Notifications.getPermissionsAsync();
  return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  if (!notificationsSupported) return 'unsupported';
  const p = await Notifications.requestPermissionsAsync();
  return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
}

let syncing: Promise<void> = Promise.resolve();

/** Replace every queued reminder with a fresh plan from the current state. */
export function syncReminders(state: AppState) {
  if (!notificationsSupported) return Promise.resolve();
  syncing = syncing.then(async () => {
    try {
      const perm = await Notifications.getPermissionsAsync();
      if (!perm.granted) return;
      await Notifications.cancelAllScheduledNotificationsAsync();
      for (const r of planReminders(state, new Date(), makeT(state.lang))) {
        await Notifications.scheduleNotificationAsync({
          identifier: r.id,
          content: { title: r.title, body: r.body, data: r.data, sound: true },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: 'reminders' },
        });
      }
    } catch (e) {
      console.warn('Could not schedule reminders', e);
    }
  });
  return syncing;
}

export function call(phone: string) {
  // iOS may refuse short codes with "*" from inside an app; the number is still shown to dial by hand.
  Linking.openURL('tel:' + phone.replace(/[-\s]/g, '')).catch(() => {});
}
