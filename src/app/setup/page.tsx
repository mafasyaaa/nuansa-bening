import Link from "next/link";
import { Database, ShieldCheck, Rocket } from "lucide-react";
import { isLocalPreviewEnabled } from "@/lib/preview-store";

export default function SetupPage() {
  const previewActive = isLocalPreviewEnabled();
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-600 text-white">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Setup Database Supabase &amp; Hosting Vercel
            </h1>
            <p className="text-sm text-slate-500">
              Aplikasi siap dijalankan — lengkapi koneksi Supabase Anda terlebih dahulu.
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-5 text-sm text-slate-700">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h2 className="font-semibold text-slate-900">
              1. Buat Project Gratis di Supabase
            </h2>
            <p className="mt-1 text-slate-600">
              Buka <strong>supabase.com</strong> → buat project baru → masuk ke{" "}
              <strong>SQL Editor</strong>, lalu jalankan isi file{" "}
              <code className="rounded bg-slate-200 px-1.5 py-0.5 text-xs">
                supabase/schema.sql
              </code>
              . Untuk mengisi data contoh dari Excel, jalankan juga{" "}
              <code className="rounded bg-slate-200 px-1.5 py-0.5 text-xs">
                supabase/seed.sql
              </code>
              .
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h2 className="flex items-center gap-2 font-semibold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-teal-600" />
              2. Buat Akun Owner &amp; Kunci Pendaftaran
            </h2>
            <p className="mt-1 text-slate-600">
              Di Supabase → <strong>Authentication → Users → Add user</strong>,
              buat 1 akun email &amp; password untuk Owner. Setelah itu, di{" "}
              <strong>Authentication → Providers → Email</strong>, matikan opsi{" "}
              <em>Enable Sign Ups</em> agar orang luar tidak bisa mendaftar.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h2 className="flex items-center gap-2 font-semibold text-slate-900">
              <Rocket className="h-4 w-4 text-teal-600" />
              3. Isi Environment Variables (Lokal &amp; Vercel)
            </h2>
            <p className="mt-1 text-slate-600">
              Salin{" "}
              <code className="rounded bg-slate-200 px-1.5 py-0.5 text-xs">
                .env.example
              </code>{" "}
              menjadi{" "}
              <code className="rounded bg-slate-200 px-1.5 py-0.5 text-xs">
                .env.local
              </code>{" "}
              (atau masukkan ke Project Settings → Environment Variables di Vercel):
            </p>
            <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
{`NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
OWNER_EMAIL=email-owner-anda@gmail.com`}
            </pre>
          </div>
        </div>

        {previewActive && (
          <div className="mt-6 flex justify-end">
            <Link
              href="/"
              className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
            >
              ← Kembali ke Dashboard Preview
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
