// Fan engagement: "Who will win?" poll, match photos, sponsor click tracking and share links.
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { API_URL, getToken } from './client';

/** Public website, used in share messages so WhatsApp shows a link preview. */
export const SITE_URL = 'https://cricket.chopanekdajainsamaj.com';

const DEVICE_KEY = 'cjsc.device';
let deviceId: string | null = null;

/** A random id for this install, so polls count one vote per phone without an account. */
export async function getDeviceId(): Promise<string> {
  if (deviceId) return deviceId;
  const make = () => Array.from({ length: 32 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');
  try {
    if (Platform.OS === 'web') {
      deviceId = localStorage.getItem(DEVICE_KEY) || make();
      localStorage.setItem(DEVICE_KEY, deviceId);
    } else {
      deviceId = (await SecureStore.getItemAsync(DEVICE_KEY)) || make();
      await SecureStore.setItemAsync(DEVICE_KEY, deviceId);
    }
  } catch {
    deviceId = deviceId || make();
  }
  return deviceId;
}

async function call<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = { 'x-device-id': await getDeviceId() };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${API_URL}/api${path}`, {
    method: init.method || 'GET',
    headers,
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || 'Something went wrong');
  return data as T;
}

export type Poll = {
  open: boolean;
  total: number;
  teams: { team_id: number; votes: number; percent: number }[];
  my_vote: number | null;
};
export type MatchPhoto = { id: number; url: string; caption: string | null; created_at: string };

export const getPoll = (matchId: number) => call<Poll>(`/matches/${matchId}/poll`);
export const vote = (matchId: number, teamId: number) =>
  call<Poll>(`/matches/${matchId}/poll`, { method: 'POST', body: { team_id: teamId } });
export const getPhotos = (matchId: number) => call<MatchPhoto[]>(`/matches/${matchId}/photos`);

/** Opening a sponsor goes through the API so the click is counted, then on to their website. */
export const sponsorVisitUrl = (id: number) => `${API_URL}/api/sponsors/${id}/visit?src=app`;

export const matchUrl = (id: number) => `${SITE_URL}/matches/${id}`;
