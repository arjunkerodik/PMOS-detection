import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { getApiBaseUrl } from '@/config/env';

const USER_STORAGE_KEY = 'pcos_user_profile_v1';
const NOTIF_STORAGE_KEY = 'pcos_notifications_v1';

export interface UserProfile {
  name: string;
  phone: string;
  loggedInAt: number;
}

export interface AppNotification {
  id: string;
  name: string;
  phone: string;
  type: 'welcome' | 'period' | 'screening' | 'exercise' | 'general';
  title: string;
  message: string;
  timestamp: number;
  deliveredViaBackend: boolean;
}

export async function loadUserProfile(): Promise<UserProfile | null> {
  try {
    const raw = await AsyncStorage.getItem(USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));
}

export async function clearUserProfile(): Promise<void> {
  await AsyncStorage.removeItem(USER_STORAGE_KEY);
}

export async function loadNotifications(): Promise<AppNotification[]> {
  try {
    const raw = await AsyncStorage.getItem(NOTIF_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AppNotification[]) : [];
  } catch {
    return [];
  }
}

export async function dispatchNotification(params: {
  name: string;
  phone: string;
  type: AppNotification['type'];
  title: string;
  message: string;
}): Promise<AppNotification> {
  let deliveredViaBackend = false;
  const baseUrl = getApiBaseUrl();

  if (baseUrl) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`${baseUrl}/notify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'ngrok-skip-browser-warning': 'true',
        },
        body: JSON.stringify({
          name: params.name,
          phone: params.phone,
          type: params.type,
          message: `${params.title}: ${params.message}`,
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        deliveredViaBackend = true;
      }
    } catch {
      // Backend offline — still record locally
    }
  }

  // Trigger browser notification on web if permission is granted
  if (Platform.OS === 'web' && typeof window !== 'undefined' && 'Notification' in window) {
    try {
      if (Notification.permission === 'granted') {
        new Notification(params.title, { body: params.message });
      }
    } catch {
      // Ignore browser notification restrictions
    }
  }

  const item: AppNotification = {
    id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: params.name,
    phone: params.phone,
    type: params.type,
    title: params.title,
    message: params.message,
    timestamp: Date.now(),
    deliveredViaBackend,
  };

  const existing = await loadNotifications();
  const updated = [item, ...existing].slice(0, 25);
  await AsyncStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(updated));
  return item;
}
