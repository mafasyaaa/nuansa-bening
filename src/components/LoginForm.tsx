"use client";

import { useState, useTransition } from "react";
import { loginAction } from "@/app/actions";
import { Lock, Sparkles } from "lucide-react";

export function LoginForm({ initialError }: { initialError?: string }) {
  const [error, setError] = useState(initialError ?? "");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError("");
    startTransition(async () => {
      const res = await loginAction(formData);
      if (res && !res.ok) {
        setError(res.message);
      }
    });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-white p-7 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-600 text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Nuansa Bening</h1>
            <p className="text-xs text-slate-500">
              Portal Owner — Kas, Profit &amp; Operasional
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form action={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Email Owner
            </label>
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="owner@nuansabening.id"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {isPending ? "Memverifikasi..." : "Masuk sebagai Owner"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-400">
          Akses diproteksi oleh Supabase Auth &amp; Row Level Security.
        </p>
      </div>
    </div>
  );
}
