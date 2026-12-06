import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

/**
 * API-adressen. Telefonen kan ikke bruge "localhost" (det er telefonen selv),
 * så vi tager IP'en fra Expo-dev-serveren, som kører på din computer.
 * Du kan også sætte EXPO_PUBLIC_API_URL i en .env-fil.
 */
const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ?? (devHost ? `http://${devHost}:3000` : 'http://localhost:3000');

// ---- Typer (de samme som i backendens entities) ----
export type Store = { id: number; name: string; address: string };

export type Offer = {
  id: number;
  title: string;
  description: string;
  originalPrice: number;
  price: number;
  quantity: number;
  quantityLeft: number;
  weightKg: number;
  pickupStart: string;
  pickupEnd: string;
  status: 'ACTIVE' | 'SOLD_OUT' | 'EXPIRED';
  storeId: number;
  store?: Store;
};

export type Reservation = {
  id: number;
  quantity: number;
  pickupCode: string;
  status: 'RESERVED' | 'PICKED_UP' | 'CANCELLED';
  createdAt: string;
  offer: Offer;
};

export type Stats = { pickups: number; kgSaved: number; co2SavedKg: number; moneySaved: number };

// ---- Token ----
let token: string | null = null;
export const loadToken = async () => (token = await AsyncStorage.getItem('token'));
export const saveToken = async (t: string | null) => {
  token = t;
  if (t) await AsyncStorage.setItem('token', t);
  else await AsyncStorage.removeItem('token');
};

/** Lille fetch-hjælper der sætter JSON + token og kaster pæne fejl */
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(API_URL + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data.message) ? data.message.join(', ') : data.message;
    throw new Error(msg ?? 'Noget gik galt');
  }
  return data as T;
}

export const time = (iso: string) =>
  new Date(iso).toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' });
