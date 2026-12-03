"use client";

import { Fragment, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Download } from "lucide-react";
import { SwipeTableWrapper } from "@/components/SwipeTableWrapper";
import { formatDateID, formatRupiah } from "@/lib/finance";
import type { DailyLedgerRow } from "@/lib/types";

export function DailyLedgerClient({
  rows,
  openingBalance,
  totalCashIn,
  totalCashOut,
  currentBalance,
}: {
  rows: DailyLedgerRow[];
  openingBalance: number;
  totalCashIn: number;
  totalCashOut: number;
  currentBalance: number;
}) {
  const [expandedDate, setExpandedDate] = useState<string | null>(
    rows[rows.length - 1]?.date ?? null
  );
  const [monthFilter, setMonthFilter] = useState<string>("");

  const filteredRows = useMemo(() => {
    const list = monthFilter
      ? rows.filter((r) => r.date.startsWith(monthFilter))
      : rows;
    return [...list].reverse();
  }, [rows, monthFilter]);

  function handleExportCsv() {
    const header = [
      "Tanggal",
      "Saldo Awal",
      "Kas Masuk",
      "Kas Keluar",
      "Selisih / Profit Harian",
      "Saldo Akhir",
    ];
    const csvRows = rows.map((r) => [
      r.date,
      r.openingBalance,
      r.cashIn,
      r.cashOut,
      r.netCashFlow,
      r.closingBalance,
    ]);
    const csvContent =
      "\uFEFF" +
      [header, ...csvRows]
        .map((row) => row.map((cell) => `"${String(cell)}"`).join(","))
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "nuansa-bening-saldo-harian.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {/* Ringkasan Saldo Total */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Saldo Awal Pembukuan
          </p>
          <p className="tabular-nums mt-1 text-lg font-bold text-slate-900">
            {formatRupiah(openingBalance)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Akumulasi Kas Masuk
          </p>
          <p className="tabular-nums mt-1 text-lg font-bold text-emerald-700">
            {formatRupiah(totalCashIn)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Akumulasi Kas Keluar
          </p>
          <p className="tabular-nums mt-1 text-lg font-bold text-rose-700">
            {formatRupiah(totalCashOut)}
          </p>
        </div>
        <div className="rounded-2xl border border-teal-200 bg-teal-50 p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-teal-800">
            Saldo Kas Berjalan
          </p>
          <p className="tabular-nums mt-1 text-lg font-bold text-teal-900">
            {formatRupiah(currentBalance)}
          </p>
        </div>
      </div>

      {/* Tabel Buku Kas Harian */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Buku Kas Harian
            </h2>
            <p className="text-xs text-slate-500">
              Klik baris tanggal untuk melihat rincian Kas Masuk &amp; Kas
              Keluar.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-700"
            />
            {monthFilter && (
              <button
                type="button"
                onClick={() => setMonthFilter("")}
                className="text-xs font-medium text-slate-500 underline"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={rows.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        <SwipeTableWrapper>
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">Tanggal</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">
                  Saldo Awal
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-right">
                  Kas Masuk
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-right">
                  Kas Keluar
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-right">
                  Profit Hari Ini
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-right">
                  Saldo Akhir
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-slate-500"
                  >
                    Belum ada mutasi kas pada periode ini.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const isOpen = expandedDate === row.date;
                  return (
                    <Fragment key={row.date}>
                      <tr
                        onClick={() =>
                          setExpandedDate(isOpen ? null : row.date)
                        }
                        className="cursor-pointer hover:bg-slate-50"
                      >
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900">
                          <span className="inline-flex items-center gap-1.5">
                            {isOpen ? (
                              <ChevronDown className="h-4 w-4 text-slate-400" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-slate-400" />
                            )}
                            {formatDateID(row.date)}
                          </span>
                        </td>
                        <td className="tabular-nums whitespace-nowrap px-4 py-3 text-right text-slate-600">
                          {formatRupiah(row.openingBalance)}
                        </td>
                        <td className="tabular-nums whitespace-nowrap px-4 py-3 text-right font-semibold text-emerald-700">
                          {formatRupiah(row.cashIn)}
                        </td>
                        <td className="tabular-nums whitespace-nowrap px-4 py-3 text-right font-semibold text-rose-700">
                          {formatRupiah(row.cashOut)}
                        </td>
                        <td
                          className={`tabular-nums whitespace-nowrap px-4 py-3 text-right font-semibold ${
                            row.netCashFlow >= 0
                              ? "text-teal-700"
                              : "text-rose-700"
                          }`}
                        >
                          {formatRupiah(row.netCashFlow)}
                        </td>
                        <td className="tabular-nums whitespace-nowrap px-4 py-3 text-right font-bold text-slate-900">
                          {formatRupiah(row.closingBalance)}
                        </td>
                      </tr>

                      {isOpen && (
                        <tr className="bg-slate-50/90">
                          <td colSpan={6} className="p-4">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                              <div className="rounded-xl border border-emerald-200 bg-white p-3.5">
                                <p className="text-xs font-bold uppercase text-emerald-700">
                                  Kas Masuk ({row.cashInItems.length})
                                </p>
                                {row.cashInItems.length === 0 ? (
                                  <p className="mt-2 text-xs text-slate-400">
                                    Tidak ada kas masuk.
                                  </p>
                                ) : (
                                  <ul className="mt-2 space-y-1.5 text-xs">
                                    {row.cashInItems.map((i) => (
                                      <li
                                        key={i.id}
                                        className="flex justify-between gap-2"
                                      >
                                        <span className="text-slate-700">
                                          {i.source_type}
                                          {i.notes ? ` — ${i.notes}` : ""}
                                        </span>
                                        <span className="tabular-nums shrink-0 font-semibold text-emerald-700">
                                          +{formatRupiah(i.amount)}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>

                              <div className="rounded-xl border border-rose-200 bg-white p-3.5">
                                <p className="text-xs font-bold uppercase text-rose-700">
                                  Kas Keluar ({row.cashOutItems.length})
                                </p>
                                {row.cashOutItems.length === 0 ? (
                                  <p className="mt-2 text-xs text-slate-400">
                                    Tidak ada kas keluar.
                                  </p>
                                ) : (
                                  <ul className="mt-2 space-y-1.5 text-xs">
                                    {row.cashOutItems.map((o) => (
                                      <li
                                        key={o.id}
                                        className="flex justify-between gap-2"
                                      >
                                        <span className="text-slate-700">
                                          {o.item_name} ({o.category})
                                        </span>
                                        <span className="tabular-nums shrink-0 font-semibold text-rose-700">
                                          -{formatRupiah(o.amount)}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </SwipeTableWrapper>
      </div>
    </div>
  );
}
