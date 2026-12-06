"use client";

import { Croissant, Leaf, LogOut, Plus, ShoppingBag, Sprout, Tag } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { Counter } from "@/components/Counter";
import { CreateOfferForm } from "@/components/CreateOfferForm";
import { CreateStoreForm } from "@/components/CreateStoreForm";
import { OfferCard } from "@/components/OfferCard";
import { StatTile } from "@/components/StatTile";
import { API_URL, Offer, Reservation, Store, api, getToken, setToken } from "@/lib/api";
import { num } from "@/lib/format";

/** Samme faktor som i backenden (reservations.ts) – find en kilde til rapporten */
const CO2_PER_KG = 2.5;

export default function DashboardPage() {
  const router = useRouter();
  const [store, setStore] = useState<Store | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [newIds, setNewIds] = useState<number[]>([]);
  const [announcement, setAnnouncement] = useState("");

  const loadData = useCallback(async (s: Store) => {
    const [o, r] = await Promise.all([
      api<Offer[]>(`/stores/${s.id}/offers`),
      api<Reservation[]>(`/stores/${s.id}/reservations`),
    ]);
    setOffers(o);
    setReservations(r);
  }, []);

  useEffect(() => {
    if (!getToken()) return router.replace("/");
    api<Store[]>("/stores/mine")
      .then((stores) => {
        if (stores[0]) {
          setStore(stores[0]);
          return loadData(stores[0]);
        }
      })
      .catch(() => router.replace("/"));
  }, [router, loadData]);

  // Realtid: nye reservationer fra appen dukker op her
  useEffect(() => {
    if (!store) return;
    const socket = io(API_URL);
    socket.emit("joinStore", store.id);
    socket.on("reservation.created", (r: Reservation) => {
      setReservations((prev) => [r, ...prev]);
      setNewIds((prev) => [...prev, r.id]);
      setAnnouncement(`Ny reservation: ${r.quantity} × ${r.offer.title} til ${r.user?.name ?? "en kunde"}`);
    });
    socket.on("reservation.updated", () => loadData(store));
    socket.on("offer.updated", (o: Offer) =>
      setOffers((prev) => prev.map((x) => (x.id === o.id ? { ...x, ...o } : x))),
    );
    return () => {
      socket.disconnect();
    };
  }, [store, loadData]);

  function logout() {
    setToken(null);
    router.replace("/");
  }

  if (!store) {
    return (
      <main className="login-wrap">
        <div className="login">
          <CreateStoreForm onCreated={(s) => { setStore(s); loadData(s); }} />
        </div>
      </main>
    );
  }

  const waiting = reservations.filter((r) => r.status === "RESERVED");
  const kgSaved = reservations
    .filter((r) => r.status === "PICKED_UP")
    .reduce((sum, r) => sum + r.quantity * r.offer.weightKg, 0);
  const activeOffers = offers.filter((o) => o.status === "ACTIVE");
  const itemsLeft = activeOffers.reduce((sum, o) => sum + o.quantityLeft, 0);

  return (
    <>
      <a href="#disk" className="skip">Gå til udlevering</a>
      <main>
        <header className="topbar">
          <div className="brand">
            <div className="logo" aria-hidden="true"><Croissant size={22} /></div>
            <div>
              <h1 className="store-name">{store.name}</h1>
              <p className="muted">{store.address}</p>
            </div>
          </div>
          <button className="btn subtle" onClick={logout}>
            <LogOut size={18} aria-hidden="true" /> Log ud
          </button>
        </header>

        <p className="visually-hidden" aria-live="polite">{announcement}</p>

        <div className="bento">
          <Counter waiting={waiting} newIds={newIds} onDone={() => loadData(store)} />

          <StatTile icon={<Sprout size={18} />} label="Mad reddet" value={num(kgSaved)} unit="kg" />
          <StatTile icon={<ShoppingBag size={18} />} label="Venter på afhentning" value={String(waiting.length)} />
          <StatTile icon={<Leaf size={18} />} label="CO₂ sparet" value={num(kgSaved * CO2_PER_KG)} unit="kg" />
          <StatTile icon={<Tag size={18} />} label="Varer tilbage i dag" value={String(itemsLeft)} />

          <section className="tile span-2" style={{ alignSelf: "start" }} aria-labelledby="offers-heading">
            <div className="tile-head">
              <h2 id="offers-heading">Dagens tilbud</h2>
              <span className="muted">{activeOffers.length} aktive</span>
            </div>
            {offers.length === 0 ? (
              <p className="muted">Ingen tilbud endnu. Opret det første til højre – kunderne ser det i appen med det samme.</p>
            ) : (
              <ul className="offers">
                {offers.map((o) => <OfferCard key={o.id} offer={o} />)}
              </ul>
            )}
          </section>

          <section className="tile span-2" aria-labelledby="new-offer">
            <div className="tile-head">
              <h2 id="new-offer">Nyt tilbud</h2>
              <span className="icon" aria-hidden="true"><Plus size={18} /></span>
            </div>
            <CreateOfferForm storeId={store.id} onCreated={(o) => setOffers((p) => [o, ...p])} />
          </section>
        </div>
      </main>
    </>
  );
}
