"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import { FormEvent, useState } from "react";
import { BrandMark } from "../../frontend/src/components/BrandMark";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      if (response.ok) {
        window.location.assign("/");
        return;
      }
      const body = await response.json().catch(() => null);
      setError(body?.message ?? "Accesso non riuscito");
    } catch {
      setError("Connessione non riuscita");
    }
    setIsSubmitting(false);
  }

  return (
    <main className="lane-surface flex min-h-screen items-center justify-center p-4 text-white">
      <form onSubmit={submit} className="relative w-full max-w-sm rounded-3xl bg-white p-6 text-ink shadow-2xl">
        <BrandMark className="h-14 w-14" />
        <p className="mt-5 text-sm font-bold text-brand-600">Bowling Verona</p>
        <h1 className="text-3xl font-extrabold">Lista spesa</h1>
        <label className="mt-5 block text-sm font-semibold text-slate-600">
          Email
          <input
            type="email"
            required
            autoFocus
            autoComplete="username"
            inputMode="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1 h-12 w-full rounded-xl bg-slate-100 px-4 text-base text-ink outline-none focus:ring-2 focus:ring-brand-600"
          />
        </label>
        <label className="mt-3 block text-sm font-semibold text-slate-600">
          Password
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1 h-12 w-full rounded-xl bg-slate-100 px-4 text-base text-ink outline-none focus:ring-2 focus:ring-brand-600"
          />
        </label>
        {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-2 text-sm font-bold text-rose-800">{error}</p>}
        <button disabled={isSubmitting} className="tap-target mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 font-bold text-white transition hover:bg-brand-700 disabled:opacity-50">
          {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <ArrowRight size={18} />}
          Entra
        </button>
      </form>
    </main>
  );
}
