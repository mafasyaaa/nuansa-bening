"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Save, Shield } from "lucide-react";
import { updateSettingsAction } from "@/app/actions";
import { SwipeTableWrapper } from "@/components/SwipeTableWrapper";
import type { AppSettings, AuditLog } from "@/lib/types";

export function SettingsClient({
  settings,
  auditLogs,
}: {
  settings: AppSettings;
  auditLogs: AuditLog[];
}) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSave(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateSettingsAction(formData);
      setFeedback(res);
      if (res.ok) router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Pengaturan Tarif & Saldo Awal */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">
          Pengaturan Bisnis, Tarif &amp; Saldo Awal
        </h2>
        <form
          action={handleSave}
          className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Nama Bisnis *
            </label>
            <input
              name="business_name"
              required
              defaultValue={settings.business_name}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-teal-600 focus:outline-none sm:text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Saldo Awal Kas (Rp) *
            </label>
            <input
              name="opening_balance"
              type="number"
              required
              defaultValue={settings.opening_balance}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-teal-600 focus:outline-none sm:text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Tanggal Mulai Saldo Awal *
            </label>
            <input
              name="opening_date"
              type="date"
              required
              defaultValue={settings.opening_date}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-teal-600 focus:outline-none sm:text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Tarif Pembersihan Awal (Rp) *
            </label>
            <input
              name="initial_cleaning_price"
              type="number"
              min={0}
              required
              defaultValue={settings.initial_cleaning_price}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-teal-600 focus:outline-none sm:text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Tarif Perawatan Berkala (Rp) *
            </label>
            <input
              name="periodic_cleaning_price"
              type="number"
              min={0}
              required
              defaultValue={settings.periodic_cleaning_price}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-teal-600 focus:outline-none sm:text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Siklus Perawatan (Bulan) *
            </label>
            <input
              name="maintenance_interval_months"
              type="number"
              min={1}
              max={24}
              required
              defaultValue={settings.maintenance_interval_months}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-teal-600 focus:outline-none sm:text-sm"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60 sm:w-auto"
            >
              <Save className="h-4 w-4" />
              {isPending ? "Menyimpan..." : "Simpan Pengaturan"}
            </button>
          </div>
        </form>
      </div>

      {/* Audit Log Keamanan */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-slate-700" />
          <h2 className="text-base font-bold text-slate-900">
            Audit Log Aktivitas (40 Terakhir)
          </h2>
        </div>

        <SwipeTableWrapper>
          <table className="w-full min-w-[640px] border-collapse text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">Waktu</th>
                <th className="whitespace-nowrap px-4 py-3">Aksi</th>
                <th className="whitespace-nowrap px-4 py-3">Modul</th>
                <th className="whitespace-nowrap px-4 py-3">Ringkasan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    Belum ada log aktivitas.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                      {new Date(log.created_at).toLocaleString("id-ID", {
                        timeZone: "Asia/Jakarta",
                      })}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        {log.action}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {log.entity}
                    </td>
                    <td className="px-4 py-3 text-slate-800">{log.summary}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </SwipeTableWrapper>
      </div>
    </div>
  );
}
