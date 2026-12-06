"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Offer, api } from "@/lib/api";

export function CreateOfferForm(props: { storeId: number; onCreated: (o: Offer) => void }) {
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const at = (hhmm: string) => {
      const [h, m] = hhmm.split(":").map(Number);
      const d = new Date();
      d.setHours(h, m, 0, 0);
      return d.toISOString();
    };
    try {
      const offer = await api<Offer>("/offers", {
        method: "POST",
        body: JSON.stringify({
          storeId: props.storeId,
          title: f.get("title"),
          description: f.get("description"),
          originalPrice: Number(f.get("originalPrice")),
          price: Number(f.get("price")),
          quantity: Number(f.get("quantity")),
          weightKg: Number(f.get("weightKg")),
          pickupStart: at(String(f.get("pickupStart"))),
          pickupEnd: at(String(f.get("pickupEnd"))),
        }),
      });
      props.onCreated(offer);
      form.reset();
      setError("");
      setSaved(`Tilbud oprettet: ${offer.title}. Det kan nu ses i appen.`);
    } catch (err) {
      setSaved("");
      setError((err as Error).message);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <label>Hvad sælger du?<input name="title" placeholder="Pose med dagens brød" required /></label>
      <label>Beskrivelse (valgfri)<input name="description" placeholder="Blandet brød og boller" /></label>
      <div className="pair">
        <label>Normalpris (kr.)<input name="originalPrice" type="number" min="0" inputMode="decimal" required /></label>
        <label>Din pris (kr.)<input name="price" type="number" min="0" inputMode="decimal" required /></label>
      </div>
      <div className="pair">
        <label>Antal<input name="quantity" type="number" min="1" defaultValue={1} required /></label>
        <label>Vægt pr. stk. (kg)<input name="weightKg" type="number" min="0" step="0.1" defaultValue={0.5} required /></label>
      </div>
      <div className="pair">
        <label>Afhentning fra<input name="pickupStart" type="time" defaultValue="17:00" required /></label>
        <label>Til<input name="pickupEnd" type="time" defaultValue="19:00" required /></label>
      </div>
      <div aria-live="polite">
        {error && <p className="error">{error}</p>}
        {saved && <p className="muted">{saved}</p>}
      </div>
      <button className="btn" type="submit"><Plus size={18} aria-hidden="true" /> Opret tilbud</button>
    </form>
  );
}
