export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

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
  status: "ACTIVE" | "SOLD_OUT" | "EXPIRED";
  storeId: number;
};

export type Reservation = {
  id: number;
  quantity: number;
  pickupCode: string;
  status: "RESERVED" | "PICKED_UP" | "CANCELLED";
  createdAt: string;
  offer: Offer;
  user?: { name: string };
};

// ---- Token gemmes i localStorage ----
export const getToken = () =>
  typeof window === "undefined" ? null : localStorage.getItem("token");
export const setToken = (t: string | null) =>
  t ? localStorage.setItem("token", t) : localStorage.removeItem("token");

/** Lille fetch-hjælper der sætter JSON + token og kaster pæne fejl */
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(API_URL + path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data.message) ? data.message.join(", ") : data.message;
    throw new Error(msg ?? "Noget gik galt");
  }
  return data as T;
}
