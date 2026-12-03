"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { ChevronUp, Plus, Trash2 } from "lucide-react";
import {
  createOrderAction,
  deleteOrderAction,
  updateOrderStatusAction,
} from "@/app/actions";
import { RupiahInput } from "@/components/RupiahInput";
import { SwipeTableWrapper } from "@/components/SwipeTableWrapper";
import {
  formatDateID,
  formatRupiah,
  generateNextCode,
} from "@/lib/finance";
import {
  SERVICE_TYPES,
  WORK_STATUSES,
  type AppSettings,
  type CustomerScheduleSummary,
  type OrderSummary,
  type ServiceType,
  type WorkStatus,
} from "@/lib/types";

const PAYMENT_BADGE = {
  Lunas: "bg-emerald-100 text-emerald-700",
  Sebagian: "bg-amber-100 text-amber-800",
  "Belum Dibayar": "bg-rose-100 text-rose-700",
};

export function OrdersClient({
  orders,
  customers,
  settings,
  todayISO,
}: {
  orders: OrderSummary[];
  customers: CustomerScheduleSummary[];
  settings: AppSettings;
  todayISO: string;
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [serviceType, setServiceType] =
    useState<ServiceType>("Perawatan Berkala");
  const [billAmount, setBillAmount] = useState<number>(
    settings.periodic_cleaning_price
  );
  const [statusFilter, setStatusFilter] = useState<string>("Semua");
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const suggestedInvoice = useMemo(
    () =>
      generateNextCode(
        orders.map((o) => o.invoice_no),
        "INV-",
        3
      ),
    [orders]
  );

  const filtered = useMemo(() => {
    if (statusFilter === "Semua") return orders;
    if (statusFilter === "Belum Lunas") {
      return orders.filter(
        (o) => o.work_status !== "Batal" && o.remainingAmount > 0
      );
    }
    return orders.filter((o) => o.work_status === statusFilter);
  }, [orders, statusFilter]);

  function handleServiceTypeChange(val: ServiceType) {
    setServiceType(val);
    setBillAmount(
      val === "Pembersihan Awal"
        ? settings.initial_cleaning_price
        : settings.periodic_cleaning_price
    );
  }

  function handleCreate(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const res = await createOrderAction(formData);
      setFeedback(res);
      if (res.ok) {
        setStatusFilter("Semua");
        setShowForm(false);
        router.refresh();
      }
    });
  }

  function handleStatusChange(orderId: string, newStatus: WorkStatus) {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateOrderStatusAction(orderId, newStatus);
      setFeedback(res);
      if (res.ok) router.refresh();
    });
  }

  function handleDelete(orderId: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteOrderAction(orderId);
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

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Total <strong className="text-slate-900">{orders.length}</strong>{" "}
          pekerjaan tercatat
        </p>
        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-700"
        >
          {showForm ? (
            <>
              <ChevronUp className="h-4 w-4" />
              Tutup Form
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Buat Pekerjaan &amp; Tagihan
            </>
          )}
        </button>
      </div>

      {/* Form Collapsible */}
      {showForm && (
        <div className="rounded-2xl border border-teal-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Pekerjaan &amp; Tagihan Baru
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Pembayaran dicatat terpisah di{" "}
            <Link
              href="/kas-masuk"
              className="font-semibold text-emerald-700 underline"
            >
              Kas Masuk
            </Link>
            , biaya lapangan dicatat di{" "}
            <Link
              href="/kas-keluar"
              className="font-semibold text-rose-700 underline"
            >
              Kas Keluar
            </Link>
            .
          </p>

          <form
            key={suggestedInvoice}
            action={handleCreate}
            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                No. Tagihan *
              </label>
              <input
                name="invoice_no"
                required
                defaultValue={suggestedInvoice}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base uppercase focus:border-teal-600 focus:outline-none sm:text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Pelanggan *
              </label>
              <select
                name="customer_id"
                required
                defaultValue=""
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base focus:border-teal-600 focus:outline-none sm:text-sm"
              >
                <option value="" disabled>
                  -- Pilih Pelanggan --
                </option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.customer_code} - {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Tanggal Pekerjaan *
              </label>
              <input
                name="service_date"
                type="date"
                required
                defaultValue={todayISO}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-teal-600 focus:outline-none sm:text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Jenis Layanan *
              </label>
              <select
                name="service_type"
                value={serviceType}
                onChange={(e) =>
                  handleServiceTypeChange(e.target.value as ServiceType)
                }
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base focus:border-teal-600 focus:outline-none sm:text-sm"
              >
                {SERVICE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Nilai Tagihan (Rp) *
              </label>
              <RupiahInput
                name="bill_amount"
                value={billAmount}
                onValueChange={(num) => setBillAmount(num)}
                min={0}
                required
                accent="teal"
                placeholder="Contoh: 100.000"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Status Pekerjaan *
              </label>
              <select
                name="work_status"
                defaultValue="Terjadwal"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base focus:border-teal-600 focus:outline-none sm:text-sm"
              >
                {WORK_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600">
                Catatan Pekerjaan
              </label>
              <input
                name="notes"
                placeholder="Contoh: 2 toilet lantai 1 & 2"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-teal-600 focus:outline-none sm:text-sm"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <button
                type="submit"
                disabled={isPending || customers.length === 0}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60 sm:w-auto"
              >
                <Plus className="h-4 w-4" />
                {isPending ? "Menyimpan..." : "Simpan Order"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Daftar Pekerjaan & Profit per Job */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Daftar Pekerjaan &amp; Profit per Job
          </h2>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {["Semua", "Belum Lunas", ...WORK_STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  statusFilter === st
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <SwipeTableWrapper>
          <table className="w-full min-w-[960px] border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">Invoice</th>
                <th className="whitespace-nowrap px-4 py-3">Tanggal</th>
                <th className="whitespace-nowrap px-4 py-3">Pelanggan</th>
                <th className="whitespace-nowrap px-4 py-3">Status Kerja</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">
                  Tagihan
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-right">
                  Masuk
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-right">
                  Biaya Job
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-right">
                  Profit Job
                </th>
                <th className="whitespace-nowrap px-4 py-3">Bayar</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="px-4 py-10 text-center text-slate-500"
                  >
                    Belum ada order pada filter ini.
                  </td>
                </tr>
              ) : (
                filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3">
                      <p className="font-bold text-slate-900">{o.invoice_no}</p>
                      <p className="text-xs text-slate-500">{o.service_type}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <p className="text-slate-700">
                        {formatDateID(o.service_date)}
                      </p>
                      {o.next_service_date && (
                        <p className="text-xs text-teal-700">
                          Next: {formatDateID(o.next_service_date)}
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <p className="font-semibold text-slate-900">
                        {o.customer?.name ?? "-"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {o.customer?.customer_code}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <select
                        value={o.work_status}
                        disabled={isPending}
                        onChange={(e) =>
                          handleStatusChange(o.id, e.target.value as WorkStatus)
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-teal-600 focus:outline-none"
                      >
                        {WORK_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="tabular-nums whitespace-nowrap px-4 py-3 text-right text-slate-800">
                      {formatRupiah(o.bill_amount)}
                    </td>
                    <td className="tabular-nums whitespace-nowrap px-4 py-3 text-right text-emerald-700">
                      {formatRupiah(o.paidAmount)}
                    </td>
                    <td className="tabular-nums whitespace-nowrap px-4 py-3 text-right text-rose-700">
                      {formatRupiah(o.directCost)}
                    </td>
                    <td
                      className={`tabular-nums whitespace-nowrap px-4 py-3 text-right font-bold ${
                        o.netProfit >= 0 ? "text-teal-700" : "text-rose-700"
                      }`}
                    >
                      {formatRupiah(o.netProfit)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          PAYMENT_BADGE[o.paymentStatus]
                        }`}
                      >
                        {o.paymentStatus}
                      </span>
                      {o.remainingAmount > 0 && (
                        <p className="mt-0.5 text-[11px] text-amber-700">
                          Sisa {formatRupiah(o.remainingAmount)}
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {o.remainingAmount > 0 && (
                          <Link
                            href={`/kas-masuk?order=${o.id}`}
                            className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            + Bayar
                          </Link>
                        )}
                        <Link
                          href={`/kas-keluar?order=${o.id}`}
                          className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          + Biaya
                        </Link>
                        {confirmDeleteId === o.id ? (
                          <button
                            type="button"
                            onClick={() => handleDelete(o.id)}
                            className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            Yakin?
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(o.id)}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Hapus Order"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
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
