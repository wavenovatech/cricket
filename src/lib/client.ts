// App-wide API client and realtime singleton.
import { io } from 'socket.io-client';
import { Platform } from 'react-native';
import { createApi } from './api';
import { createRealtime, type Realtime } from './realtime';

/**
 * API host without /api. On a phone this must be the PC's LAN IP (http://192.168.x.x:4000);
 * on the Android emulator http://10.0.2.2:4000.
 */
export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL || (Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000')
).replace(/\/$/, '');

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;

export const getToken = () => token;
export const setToken = (t: string | null) => {
  token = t;
};
export const setUnauthorizedHandler = (fn: (() => void) | null) => {
  onUnauthorized = fn;
};

export const api = createApi({ baseUrl: API_URL, getToken, onUnauthorized: () => onUnauthorized?.() });

let rt: Realtime | null = null;
/** One socket for the whole app, created on first use. */
export function realtime(): Realtime {
  if (!rt) rt = createRealtime(io, API_URL, getToken);
  return rt;
}

/**
 * Uploaded images come back with the server's PUBLIC_URL, which is often http://localhost:4000
 * in development and unreachable from a phone. Point those at API_URL instead.
 */
export function imgUrl(url?: string | null): string | null {
  if (!url) return null;
  return url.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, API_URL);
}

export type PickedImage = { uri: string; fileName?: string | null; mimeType?: string | null };

/** Upload an image picked with expo-image-picker; returns the URL to store. */
export async function uploadImage(asset: PickedImage, folder: string): Promise<string> {
  const type = asset.mimeType || 'image/jpeg';
  const ext = type.split('/')[1] || 'jpg';
  const name = asset.fileName || `photo-${Date.now()}.${ext}`;
  if (Platform.OS === 'web') {
    // On web the picker gives a blob/data URI; send a real Blob.
    const blob = await (await fetch(asset.uri)).blob();
    const file = new File([blob], name, { type });
    return api.upload(file, folder);
  }
  return api.upload({ uri: asset.uri, name, type }, folder);
}
