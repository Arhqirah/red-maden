"use client";

import { useState } from "react";
import { Store, api } from "@/lib/api";

export function CreateStoreForm(props: { onCreated: (s: Store) => void }) {
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      const store = await api<Store>("/stores", {
        method: "POST",
        body: JSON.stringify({ name: f.get("name"), address: f.get("address") }),
      });
      props.onCreated(store);
    } catch (err) {
      setError((err as Error).message);
    }
  }
  return (
    <form className="tile form" onSubmit={submit}>
      <h1>Opret din butik</h1>
      <p className="muted">Kunderne ser navn og adresse, når de reserverer.</p>
      <label>Butikkens navn<input name="name" required /></label>
      <label>Adresse<input name="address" autoComplete="street-address" required /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" type="submit">Opret butik</button>
    </form>
  );
}
