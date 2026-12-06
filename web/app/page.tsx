"use client";

import { Croissant, LogIn } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, setToken } from "@/lib/api";

type LoginResponse = { accessToken: string; user: { role: string } };

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("bager@test.dk");
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (res.user.role !== "STORE_OWNER") {
        throw new Error("Denne konto er en kundekonto. Kunder bruger Red Maden-appen.");
      }
      setToken(res.accessToken);
      router.push("/dashboard");
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <main className="login-wrap">
      <div className="login">
        <form className="tile form" onSubmit={onSubmit}>
          <div className="logo" aria-hidden="true"><Croissant size={22} /></div>
          <div>
            <h1>Red Maden for butikker</h1>
            <p className="muted">Sælg dagens overskud til naboerne i stedet for at smide det ud.</p>
          </div>
          <label>
            E-mail
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            Adgangskode
            <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn" type="submit" disabled={loading}>
            <LogIn size={18} aria-hidden="true" />
            {loading ? "Logger ind…" : "Log ind"}
          </button>
        </form>
      </div>
    </main>
  );
}
