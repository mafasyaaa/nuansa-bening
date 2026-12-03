"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { ArrowUpCircle, ChevronUp, Plus, Trash2 } from "lucide-react";
import { createCashOutAction, deleteCashOutAction } from "@/app/actions";
import { RupiahInput } from "@/components/RupiahInput";
import { SwipeTableWrapper } from "@/components/SwipeTableWrapper";
import { formatDateID, formatRupiah } from "@/lib/finance";
import {
  CASH_OUT_CATEGORIES,
  PAYMENT_METHODS,
  type CashOutCategory,
  type CashOutTransaction,
  type OrderSummary,
} from "@/lib/types";

export function CashOutClient({
  cashOut,
  orders,
  todayISO,
  initialOrderId,
}: {
  cashOut: CashOutTransaction[];
  orders: OrderSummary[];
  todayISO: string;
  initialOrderId?: string;
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState<boolean>(Boolean(initialOrderId));
  const [amount, setAmount] = useState<string>("");
  const [category, setCategory] = useState<CashOutCategory>(
    initialOrderId ? "Biaya Lapangan / BBM" : "Pembelian Bahan / Obat"
  );
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    initialOrderId ?? ""
  );
  const [monthFilter, setMonthFilter] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("Semua");
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const orderMap = useMemo(
    () => new Map(orders.map((o) => [o.id, o])),
    [orders]
  );

  const filtered = useMemo(() => {
    return cashOut.filter((tx) => {
      const matchMonth =
        !monthFilter || tx.transaction_date.startsWith(monthFilter);
      const matchCat =
        categoryFilter === "Semua" || tx.category === categoryFilter;
      return matchMonth && matchCat;
    });
  }, [cashOut, monthFilter, categoryFilter]);

  const totalFiltered = useMemo(
    () => filtered.reduce((s, tx) => s + Number(tx.amount), 0),
    [filtered]
  );

  const quickTotals = useMemo(() => {
    const jobCost = filtered
      .filter((tx) => Boolean(tx.order_id))
      .reduce((s, tx) => s + Number(tx.amount), 0);
    const bahan = filtered
      .filter((tx) => tx.category === "Pembelian Bahan / Obat")
      .reduce((s, tx) => s + Number(tx.amount), 0);
    const gajiKasbon = filtered
      .filter(
        (tx) =>
          tx.category === "Gaji Karyawan" || tx.category === "Kasbon Karyawan"
      )
      .reduce((s, tx) => s + Number(tx.amount), 0);
    return { jobCost, bahan, gajiKasbon };
  }, [filtered]);

  function handleCreate(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const res = await createCashOutAction(formData);
      setFeedback(res);
      if (res.ok) {
        setSelectedOrderId("");
        setAmount("");
        setShowForm(false);
        router.refresh();
      }
    });
  }

  function handleDelete(id: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteCashOutAction(id);
      setFeedback(res);
      setConfirmDeleteId(null);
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

      {/* Summary & Action Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <ArrowUpCircle className="h-7 w-7 shrink-0 text-rose-600" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-rose-800">
              Total Kas Keluar (Sesuai Filter)
            </p>
            <p className="tabular-nums text-xl font-bold text-rose-700">
              {formatRupiah(totalFiltered)}{" "}
              <span className="text-xs font-normal text-rose-700/80">
                ({filtered.length} transaksi)
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700"
        >
          {showForm ? (
            <>
              <ChevronUp className="h-4 w-4" />
              Tutup Form
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Catat Kas Keluar
            </>
          )}
        </button>
      </div>

      {/* Ringkasan Cepat Kategori */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Biaya Langsung Job
          </p>
          <p className="tabular-nums mt-1 text-lg font-bold text-slate-900">
            {formatRupiah(quickTotals.jobCost)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Belanja Bahan / Obat
          </p>
          <p className="tabular-nums mt-1 text-lg font-bold text-slate-900">
            {formatRupiah(quickTotals.bahan)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Gaji &amp; Kasbon
          </p>
          <p className="tabular-nums mt-1 text-lg font-bold text-slate-900">
            {formatRupiah(quickTotals.gajiKasbon)}
          </p>
        </div>
      </div>

      {/* Form Input Kas Keluar (Collapsible) */}
      {showForm && (
        <div className="rounded-2xl border border-rose-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Catat Kas Keluar Baru
          </h2>

          <form
            action={handleCreate}
            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Tanggal Keluar *
              </label>
              <input
                name="transaction_date"
                type="date"
                required
                defaultValue={todayISO}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-rose-600 focus:outline-none sm:text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Kategori Pengeluaran *
              </label>
              <select
                name="category"
                value={category}
                onChange={(e) => setCategory(e.target.value as CashOutCategory)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base focus:border-rose-600 focus:outline-none sm:text-sm"
              >
                {CASH_OUT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Nama Item / Keperluan *
              </label>
              <input
                name="item_name"
                required
                placeholder="Contoh: BBM / Obat Biru / Gaji Ahmad"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-rose-600 focus:outline-none sm:text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Nominal Keluar (Rp) *
              </label>
              <RupiahInput
                name="amount"
                value={amount}
                onValueChange={(_, raw) => setAmount(raw)}
                min={1}
                required
                accent="rose"
                placeholder="Contoh: 45.000"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Terkait Pekerjaan (Opsional)
              </label>
              <select
                name="order_id"
                value={selectedOrderId}
                onChange={(e) => setSelectedOrderId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base focus:border-rose-600 focus:outline-none sm:text-sm"
              >
                <option value="">-- Pengeluaran Umum (Non-Job) --</option>
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.invoice_no} — {o.customer?.name} (
                    {formatDateID(o.service_date)})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Qty
                </label>
                <input
                  name="qty"
                  type="number"
                  step="any"
                  min="0.01"
                  placeholder="2"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-rose-600 focus:outline-none sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Satuan
                </label>
                <input
                  name="unit"
                  placeholder="pcs / liter"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-rose-600 focus:outline-none sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Penerima / PIC (Opsional)
              </label>
              <input
                name="recipient_or_pic"
                placeholder="Erik / Ahmad / Om Salam"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-rose-600 focus:outline-none sm:text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Metode Bayar *
              </label>
              <select
                name="payment_method"
                defaultValue="Tunai"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base focus:border-rose-600 focus:outline-none sm:text-sm"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-600">
                Catatan Tambahan
              </label>
              <input
                name="notes"
                placeholder="Detail tambahan jika perlu"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-rose-600 focus:outline-none sm:text-sm"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                {isPending ? "Menyimpan..." : "Simpan Kas Keluar"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Daftar Riwayat Kas Keluar */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Riwayat Kas Keluar
          </h2>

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
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700"
            >
              <option value="Semua">Semua Kategori</option>
              {CASH_OUT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <SwipeTableWrapper>
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">Tanggal</th>
                <th className="whitespace-nowrap px-4 py-3">Kategori</th>
                <th className="whitespace-nowrap px-4 py-3">Item / Keperluan</th>
                <th className="whitespace-nowrap px-4 py-3">Job / PIC</th>
                <th className="whitespace-nowrap px-4 py-3">Metode</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">
                  Nominal
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-slate-500"
                  >
                    Belum ada transaksi kas keluar.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => {
                  const ord = tx.order_id ? orderMap.get(tx.order_id) : null;
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                        {formatDateID(tx.transaction_date)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                          {tx.category}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {tx.item_name}
                          {tx.qty
                            ? ` (${tx.qty}${tx.unit ? ` ${tx.unit}` : ""})`
                            : ""}
                        </p>
                        {tx.notes && (
                          <p className="text-xs text-slate-500">{tx.notes}</p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                        {ord && (
                          <p className="font-semibold text-slate-800">
                            {ord.invoice_no} ({ord.customer?.name})
                          </p>
                        )}
                        {tx.recipient_or_pic && (
                          <p>PIC: {tx.recipient_or_pic}</p>
                        )}
                        {!ord && !tx.recipient_or_pic && "-"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {tx.payment_method}
                      </td>
                      <td className="tabular-nums whitespace-nowrap px-4 py-3 text-right font-bold text-rose-700">
                        -{formatRupiah(tx.amount)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {confirmDeleteId === tx.id ? (
                          <button
                            type="button"
                            onClick={() => handleDelete(tx.id)}
                            className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            Yakin?
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(tx.id)}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Hapus"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    </tr>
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
