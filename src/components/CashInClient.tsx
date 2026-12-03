"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { ArrowDownCircle, ChevronUp, Plus, Trash2 } from "lucide-react";
import { createCashInAction, deleteCashInAction } from "@/app/actions";
import { RupiahInput } from "@/components/RupiahInput";
import { SwipeTableWrapper } from "@/components/SwipeTableWrapper";
import { formatDateID, formatRupiah } from "@/lib/finance";
import {
  CASH_IN_SOURCES,
  PAYMENT_METHODS,
  type CashInSource,
  type CashInTransaction,
  type OrderSummary,
} from "@/lib/types";

export function CashInClient({
  cashIn,
  orders,
  todayISO,
  initialOrderId,
}: {
  cashIn: CashInTransaction[];
  orders: OrderSummary[];
  todayISO: string;
  initialOrderId?: string;
}) {
  const unpaidOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.work_status !== "Batal" && o.remainingAmount > 0
      ),
    [orders]
  );

  const prefilledOrder = useMemo(
    () => unpaidOrders.find((o) => o.id === initialOrderId) ?? null,
    [unpaidOrders, initialOrderId]
  );

  const router = useRouter();
  const [showForm, setShowForm] = useState<boolean>(Boolean(prefilledOrder));
  const [sourceType, setSourceType] =
    useState<CashInSource>("Pembayaran Tagihan");
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    prefilledOrder?.id ?? ""
  );
  const [amount, setAmount] = useState<string>(
    prefilledOrder ? String(prefilledOrder.remainingAmount) : ""
  );
  const [monthFilter, setMonthFilter] = useState<string>("");
  const [sourceFilter, setSourceFilter] = useState<string>("Semua");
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

  const selectedOrder = useMemo(
    () => unpaidOrders.find((o) => o.id === selectedOrderId) ?? null,
    [unpaidOrders, selectedOrderId]
  );

  const filtered = useMemo(() => {
    return cashIn.filter((tx) => {
      const matchMonth =
        !monthFilter || tx.transaction_date.startsWith(monthFilter);
      const matchSource =
        sourceFilter === "Semua" || tx.source_type === sourceFilter;
      return matchMonth && matchSource;
    });
  }, [cashIn, monthFilter, sourceFilter]);

  const totalFiltered = useMemo(
    () => filtered.reduce((s, tx) => s + Number(tx.amount), 0),
    [filtered]
  );

  function handleOrderChange(orderId: string) {
    setSelectedOrderId(orderId);
    const found = unpaidOrders.find((o) => o.id === orderId);
    if (found) {
      setAmount(String(found.remainingAmount));
    }
  }

  function handleCreate(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const res = await createCashInAction(formData);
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
      const res = await deleteCashInAction(id);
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
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <ArrowDownCircle className="h-7 w-7 shrink-0 text-emerald-600" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
              Total Kas Masuk (Sesuai Filter)
            </p>
            <p className="tabular-nums text-xl font-bold text-emerald-700">
              {formatRupiah(totalFiltered)}{" "}
              <span className="text-xs font-normal text-emerald-700/80">
                ({filtered.length} transaksi)
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700"
        >
          {showForm ? (
            <>
              <ChevronUp className="h-4 w-4" />
              Tutup Form
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Catat Kas Masuk
            </>
          )}
        </button>
      </div>

      {/* Form Input Kas Masuk (Collapsible) */}
      {showForm && (
        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Catat Kas Masuk Baru
          </h2>

          <form
            action={handleCreate}
            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Tanggal Masuk *
              </label>
              <input
                name="transaction_date"
                type="date"
                required
                defaultValue={todayISO}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-emerald-600 focus:outline-none sm:text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Sumber Kas Masuk *
              </label>
              <select
                name="source_type"
                value={sourceType}
                onChange={(e) => {
                  const next = e.target.value as CashInSource;
                  setSourceType(next);
                  if (next !== "Pembayaran Tagihan") setSelectedOrderId("");
                }}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base focus:border-emerald-600 focus:outline-none sm:text-sm"
              >
                {CASH_IN_SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {sourceType === "Pembayaran Tagihan" ? (
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Pilih Tagihan / Invoice *
                </label>
                <select
                  name="order_id"
                  required
                  value={selectedOrderId}
                  onChange={(e) => handleOrderChange(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base focus:border-emerald-600 focus:outline-none sm:text-sm"
                >
                  <option value="" disabled>
                    -- Pilih Tagihan Belum Lunas --
                  </option>
                  {unpaidOrders.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.invoice_no} — {o.customer?.name} (Sisa{" "}
                      {formatRupiah(o.remainingAmount)})
                    </option>
                  ))}
                </select>
                {selectedOrder && (
                  <p className="mt-1 text-xs text-emerald-700">
                    Sisa tagihan: {formatRupiah(selectedOrder.remainingAmount)}
                  </p>
                )}
              </div>
            ) : (
              <input type="hidden" name="order_id" value="" />
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Nominal Diterima (Rp) *
              </label>
              <RupiahInput
                name="amount"
                value={amount}
                onValueChange={(_, raw) => setAmount(raw)}
                min={1}
                required
                accent="emerald"
                placeholder="Contoh: 100.000"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Metode Pembayaran *
              </label>
              <select
                name="payment_method"
                defaultValue="Tunai"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base focus:border-emerald-600 focus:outline-none sm:text-sm"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Catatan
              </label>
              <input
                name="notes"
                placeholder="Mis. DP 50% / Pelunasan / Modal tambahan"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-emerald-600 focus:outline-none sm:text-sm"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 sm:w-auto"
              >
                <Plus className="h-4 w-4" />
                {isPending ? "Menyimpan..." : "Simpan Kas Masuk"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Daftar Riwayat Kas Masuk */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Riwayat Kas Masuk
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
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700"
            >
              <option value="Semua">Semua Sumber</option>
              {CASH_IN_SOURCES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <SwipeTableWrapper>
          <table className="w-full min-w-[740px] border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">Tanggal</th>
                <th className="whitespace-nowrap px-4 py-3">Sumber</th>
                <th className="whitespace-nowrap px-4 py-3">
                  Tagihan / Pelanggan
                </th>
                <th className="whitespace-nowrap px-4 py-3">Metode</th>
                <th className="whitespace-nowrap px-4 py-3">Catatan</th>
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
                    Belum ada transaksi kas masuk.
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
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          {tx.source_type}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-800">
                        {ord ? (
                          <span>
                            <strong>{ord.invoice_no}</strong> —{" "}
                            {ord.customer?.name}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {tx.payment_method}
                      </td>
                      <td className="max-w-[220px] truncate px-4 py-3 text-slate-600">
                        {tx.notes || "-"}
                      </td>
                      <td className="tabular-nums whitespace-nowrap px-4 py-3 text-right font-bold text-emerald-700">
                        +{formatRupiah(tx.amount)}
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
