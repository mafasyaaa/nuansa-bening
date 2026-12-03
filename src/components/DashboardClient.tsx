"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  CalendarClock,
  CheckCircle2,
  MessageCircle,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { SwipeTableWrapper } from "@/components/SwipeTableWrapper";
import {
  computeMonthlyProfitSummary,
  formatDateID,
  formatRupiah,
  formatWhatsAppUrl,
} from "@/lib/finance";
import {
  CASH_OUT_CATEGORIES,
  type CashInTransaction,
  type CashOutTransaction,
  type CustomerScheduleSummary,
  type OrderSummary,
} from "@/lib/types";

export function DashboardClient({
  todayISO,
  currentBalance,
  customers,
  orders,
  cashIn,
  cashOut,
}: {
  todayISO: string;
  currentBalance: number;
  customers: CustomerScheduleSummary[];
  orders: OrderSummary[];
  cashIn: CashInTransaction[];
  cashOut: CashOutTransaction[];
}) {
  const availableMonths = useMemo(() => {
    const set = new Set<string>([todayISO.slice(0, 7)]);
    for (const tx of cashIn) set.add(tx.transaction_date.slice(0, 7));
    for (const tx of cashOut) set.add(tx.transaction_date.slice(0, 7));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [cashIn, cashOut, todayISO]);

  const [selectedMonth, setSelectedMonth] = useState<string>(
    availableMonths[0] ?? todayISO.slice(0, 7)
  );

  const monthly = useMemo(
    () => computeMonthlyProfitSummary(selectedMonth, cashIn, cashOut),
    [selectedMonth, cashIn, cashOut]
  );

  const unpaidOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.work_status !== "Batal" && o.remainingAmount > 0
      ),
    [orders]
  );

  const totalUnpaidAmount = useMemo(
    () => unpaidOrders.reduce((s, o) => s + o.remainingAmount, 0),
    [unpaidOrders]
  );

  const dueReminders = useMemo(
    () =>
      customers.filter(
        (c) =>
          c.scheduleStatus === "Segera" || c.scheduleStatus === "Lewat jadwal"
      ),
    [customers]
  );

  const completedThisMonth = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.work_status === "Selesai" &&
          o.service_date.startsWith(selectedMonth)
      ).length,
    [orders, selectedMonth]
  );

  return (
    <div className="space-y-5">
      {/* Bar Pilih Bulan */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Periode Laporan
          </p>
          <p className="text-sm font-medium text-slate-700">
            Ringkasan Kas Masuk, Kas Keluar &amp; Profit Bersih
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label
            htmlFor="month-select"
            className="text-xs font-semibold text-slate-600"
          >
            Bulan:
          </label>
          <input
            id="month-select"
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-base font-medium text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>
      </div>

      {/* 4 Kartu Keuangan Utama */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-gradient-to-br from-teal-600 to-teal-700 p-5 text-white shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-teal-100">
              Profit Bersih
            </span>
            <TrendingUp className="h-5 w-5 shrink-0 text-teal-200" />
          </div>
          <p className="tabular-nums mt-2 text-2xl font-bold tracking-tight">
            {formatRupiah(monthly.netProfit)}
          </p>
          <p className="mt-2 text-xs text-teal-100">
            Margin Jasa:{" "}
            <strong className="tabular-nums text-white">
              {formatRupiah(monthly.grossJobProfit)}
            </strong>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Kas Masuk
            </span>
            <ArrowDownCircle className="h-5 w-5 shrink-0 text-emerald-600" />
          </div>
          <p className="tabular-nums mt-2 text-2xl font-bold text-emerald-700">
            {formatRupiah(monthly.totalCashIn)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Dari Tagihan:{" "}
            <span className="tabular-nums font-medium text-slate-700">
              {formatRupiah(monthly.jobRevenueIn)}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Kas Keluar
            </span>
            <ArrowUpCircle className="h-5 w-5 shrink-0 text-rose-600" />
          </div>
          <p className="tabular-nums mt-2 text-2xl font-bold text-rose-700">
            {formatRupiah(monthly.totalCashOut)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Job:{" "}
            <span className="tabular-nums font-medium text-slate-700">
              {formatRupiah(monthly.directJobCost)}
            </span>{" "}
            • Ops:{" "}
            <span className="tabular-nums font-medium text-slate-700">
              {formatRupiah(monthly.operatingCost)}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Saldo Kas Saat Ini
            </span>
            <Wallet className="h-5 w-5 shrink-0 text-slate-700" />
          </div>
          <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900">
            {formatRupiah(currentBalance)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Sinkron dengan{" "}
            <Link
              href="/saldo-harian"
              className="font-semibold text-teal-700 underline"
            >
              Saldo Harian
            </Link>
          </p>
        </div>
      </div>

      {/* 3 Kartu Status Ringkas */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Pekerjaan Selesai
            </p>
            <p className="tabular-nums mt-0.5 text-lg font-bold text-slate-900">
              {completedThisMonth} Job
            </p>
          </div>
          <CheckCircle2 className="h-6 w-6 text-teal-600" />
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Pelanggan Terdaftar
            </p>
            <p className="tabular-nums mt-0.5 text-lg font-bold text-slate-900">
              {customers.length} Orang
            </p>
          </div>
          <Users className="h-6 w-6 text-indigo-600" />
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Tagihan Belum Lunas
            </p>
            <p className="tabular-nums mt-0.5 text-lg font-bold text-amber-700">
              {formatRupiah(totalUnpaidAmount)}
            </p>
          </div>
          <CalendarClock className="h-6 w-6 text-amber-600" />
        </div>
      </div>

      {/* Pengeluaran & Jadwal Follow-up */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">
              Rincian Kas Keluar
            </h2>
            <Link
              href="/kas-keluar"
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              Lihat Semua →
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {CASH_OUT_CATEGORIES.map((cat) => {
              const val = monthly.categoryTotals[cat];
              const pct =
                monthly.totalCashOut > 0
                  ? Math.round((val / monthly.totalCashOut) * 100)
                  : 0;
              return (
                <div key={cat}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium text-slate-700">
                      {cat}
                    </span>
                    <span className="tabular-nums shrink-0 font-semibold text-slate-900">
                      {formatRupiah(val)}{" "}
                      <span className="text-slate-400">({pct}%)</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-rose-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">
              Pengingat Perawatan (H-7)
            </h2>
            <Link
              href="/pelanggan"
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              Semua Pelanggan →
            </Link>
          </div>
          {dueReminders.length === 0 ? (
            <div className="mt-5 rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
              Belum ada pelanggan yang masuk jadwal perawatan dalam 7 hari ke
              depan.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {dueReminders.map((c) => {
                const waUrl = formatWhatsAppUrl(
                  c.whatsapp,
                  `Halo ${c.name}, dari Nuansa Bening. Mengingatkan jadwal perawatan berkala toilet Anda pada ${formatDateID(c.nextServiceDate)}. Apakah bisa kami jadwalkan kunjungan?`
                );
                return (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {c.customer_code} — {c.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        Jadwal: {formatDateID(c.nextServiceDate)} •{" "}
                        <span
                          className={
                            c.scheduleStatus === "Lewat jadwal"
                              ? "font-semibold text-rose-600"
                              : "font-semibold text-amber-600"
                          }
                        >
                          {c.scheduleStatus}
                        </span>
                      </p>
                    </div>
                    {waUrl ? (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Chat WA
                      </a>
                    ) : (
                      <Link
                        href="/pelanggan"
                        className="shrink-0 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        Isi No. WA
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Tagihan Belum Lunas */}
      {unpaidOrders.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">
              Tagihan Belum Lunas ({unpaidOrders.length})
            </h2>
            <Link
              href="/kas-masuk"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Catat Pembayaran →
            </Link>
          </div>
          <SwipeTableWrapper>
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3">Invoice</th>
                  <th className="whitespace-nowrap px-4 py-3">Pelanggan</th>
                  <th className="whitespace-nowrap px-4 py-3">Tanggal</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">
                    Tagihan
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">
                    Masuk
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">
                    Sisa
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {unpaidOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3 font-bold text-slate-900">
                      {o.invoice_no}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                      {o.customer?.name ?? "-"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {formatDateID(o.service_date)}
                    </td>
                    <td className="tabular-nums whitespace-nowrap px-4 py-3 text-right text-slate-700">
                      {formatRupiah(o.bill_amount)}
                    </td>
                    <td className="tabular-nums whitespace-nowrap px-4 py-3 text-right text-emerald-700">
                      {formatRupiah(o.paidAmount)}
                    </td>
                    <td className="tabular-nums whitespace-nowrap px-4 py-3 text-right font-bold text-amber-700">
                      {formatRupiah(o.remainingAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </SwipeTableWrapper>
        </div>
      )}
    </div>
  );
}
