"use client";

import { CheckCircle2, Store as StoreIcon } from "lucide-react";
import { useRef, useState } from "react";
import { Reservation, api } from "@/lib/api";
import { time } from "@/lib/format";

/** Disken: indtast kundens kode → reservationen findes og udleveres */
export function Counter(props: { waiting: Reservation[]; newIds: number[]; onDone: () => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handOut(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const match = props.waiting.find((r) => r.pickupCode === code);
    if (!match) {
      setError(`Ingen reservation med koden ${code}. Tjek koden i kundens app.`);
      return;
    }
    try {
      await api(`/reservations/${match.id}/pickup`, { method: "POST", body: JSON.stringify({ code }) });
      setDone(`${match.quantity} × ${match.offer.title} udleveret til ${match.user?.name ?? "kunden"}`);
      setCode("");
      props.onDone();
      inputRef.current?.focus();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <section id="disk" className="tile counter span-2 rows-2" aria-labelledby="counter-heading">
      <div className="tile-head">
        <div>
          <h2 id="counter-heading">Udlevering</h2>
          <p className="muted">Bed kunden vise koden fra appen</p>
        </div>
        <span className="icon" aria-hidden="true"><StoreIcon size={18} /></span>
      </div>

      <form className="code-form" onSubmit={handOut}>
        <label className="visually-hidden" htmlFor="code">Kundens kode (4 cifre)</label>
        <input
          ref={inputRef}
          id="code"
          className="code-input"
          inputMode="numeric"
          pattern="[0-9]{4}"
          maxLength={4}
          placeholder="0000"
          autoComplete="off"
          value={code}
          onChange={(e) => { setCode(e.target.value.replace(/\D/g, "")); setDone(null); setError(""); }}
          aria-invalid={!!error}
          aria-describedby="code-status"
          required
        />
        <button className="btn" type="submit" disabled={code.length !== 4}>Udlevér</button>
      </form>

      <div id="code-status" aria-live="polite">
        {error && <p className="error">{error}</p>}
        {done && (
          <p className="done"><CheckCircle2 size={20} aria-hidden="true" /> {done}</p>
        )}
      </div>

      <h3 className="visually-hidden">Venter på afhentning</h3>
      {props.waiting.length === 0 ? (
        <p className="muted" style={{ marginTop: 18 }}>Ingen venter lige nu. Nye reservationer dukker op her af sig selv.</p>
      ) : (
        <ul className="queue">
          {props.waiting.map((r) => (
            <li key={r.id}>
              <div>
                <span className="who">
                  {r.user?.name}
                  {props.newIds.includes(r.id) && <span className="pill">Ny</span>}
                </span>
                <span className="muted">{r.quantity} × {r.offer.title}</span>
              </div>
              <span className="muted">kl. {time(r.createdAt)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
