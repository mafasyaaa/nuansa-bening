"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  ChevronUp,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  createCustomerAction,
  deleteCustomerAction,
  updateCustomerAction,
} from "@/app/actions";
import { SwipeTableWrapper } from "@/components/SwipeTableWrapper";
import {
  formatDateID,
  formatRupiah,
  formatWhatsAppUrl,
  generateNextCode,
} from "@/lib/finance";
import type { CustomerScheduleSummary, ScheduleStatus } from "@/lib/types";

const SCHEDULE_BADGE: Record<ScheduleStatus, string> = {
  "Belum ada jadwal": "bg-slate-100 text-slate-600",
  "Lewat jadwal": "bg-rose-100 text-rose-700",
  Segera: "bg-amber-100 text-amber-800",
  Terjadwal: "bg-emerald-100 text-emerald-700",
};

export function CustomersClient({
  customers,
  todayISO,
}: {
  customers: CustomerScheduleSummary[];
  todayISO: string;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("Semua");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<CustomerScheduleSummary | null>(null);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const suggestedCode = useMemo(
    () =>
      generateNextCode(
        customers.map((c) => c.customer_code),
        "T",
        3
      ),
    [customers]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      const matchSearch =
        !q ||
        c.customer_code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q) ||
        c.whatsapp.toLowerCase().includes(q);
      const matchStatus =
        statusFilter === "Semua" || c.scheduleStatus === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [customers, search, statusFilter]);

  function handleCreateOrUpdate(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const res = editing
        ? await updateCustomerAction(editing.id, formData)
        : await createCustomerAction(formData);
      setFeedback(res);
      if (res.ok) {
        setEditing(null);
        setShowForm(false);
        router.refresh();
      }
    });
  }

  function handleDelete(id: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteCustomerAction(id);
      setFeedback(res);
      setConfirmDeleteId(null);
      if (res.ok) router.refresh();
    });
  }

  const formOpen = showForm || Boolean(editing);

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

      {/* Action Bar Ringkas */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Total{" "}
          <strong className="text-slate-900">{customers.length}</strong>{" "}
          pelanggan terdaftar
        </p>
        <button
          type="button"
          onClick={() => {
            if (editing) {
              setEditing(null);
              setShowForm(false);
            } else {
              setShowForm(!showForm);
            }
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-700"
        >
          {formOpen ? (
            <>
              <ChevronUp className="h-4 w-4" />
              Tutup Form
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Tambah Pelanggan
            </>
          )}
        </button>
      </div>

      {/* Form Collapsible */}
      {formOpen && (
        <div className="rounded-2xl border border-teal-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              {editing
                ? `Edit Pelanggan (${editing.customer_code})`
                : "Pelanggan Baru"}
            </h2>
            {editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setShowForm(false);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                <X className="h-4 w-4" /> Batal
              </button>
            )}
          </div>

          <form
            key={editing?.id ?? `new-${suggestedCode}`}
            action={handleCreateOrUpdate}
            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                ID Pelanggan *
              </label>
              <input
                name="customer_code"
                required
                defaultValue={editing?.customer_code ?? suggestedCode}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base uppercase focus:border-teal-600 focus:outline-none sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Nama Pelanggan *
              </label>
              <input
                name="name"
                required
                placeholder="Contoh: Bu Sari"
                defaultValue={editing?.name ?? ""}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-teal-600 focus:outline-none sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                No. WhatsApp
              </label>
              <input
                name="whatsapp"
                placeholder="0812xxxxxxxx"
                defaultValue={editing?.whatsapp ?? ""}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-teal-600 focus:outline-none sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Alamat
              </label>
              <input
                name="address"
                placeholder="Contoh: Laweyan, Solo"
                defaultValue={editing?.address ?? ""}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-teal-600 focus:outline-none sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Tanggal Daftar *
              </label>
              <input
                name="registered_date"
                type="date"
                required
                defaultValue={editing?.registered_date ?? todayISO}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-teal-600 focus:outline-none sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Catatan
              </label>
              <input
                name="notes"
                placeholder="Patokan rumah, jumlah toilet, dll"
                defaultValue={editing?.notes ?? ""}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-teal-600 focus:outline-none sm:text-sm"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60 sm:w-auto"
              >
                <Plus className="h-4 w-4" />
                {isPending
                  ? "Menyimpan..."
                  : editing
                    ? "Simpan Perubahan"
                    : "Simpan Pelanggan"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filter & Tabel Pelanggan */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:w-72">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, ID, alamat, WA..."
              className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-base focus:border-teal-600 focus:outline-none sm:text-sm"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {(
              [
                "Semua",
                "Lewat jadwal",
                "Segera",
                "Terjadwal",
                "Belum ada jadwal",
              ] as const
            ).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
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
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">ID</th>
                <th className="whitespace-nowrap px-4 py-3">Pelanggan</th>
                <th className="whitespace-nowrap px-4 py-3">Alamat</th>
                <th className="whitespace-nowrap px-4 py-3">Layanan Terakhir</th>
                <th className="whitespace-nowrap px-4 py-3">Jadwal Berikutnya</th>
                <th className="whitespace-nowrap px-4 py-3">Status</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">
                  Total Bayar
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                    Tidak ada data pelanggan yang cocok.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const waUrl = formatWhatsAppUrl(
                    c.whatsapp,
                    `Halo ${c.name}, dari Nuansa Bening. Apakah toilet Anda ingin dijadwalkan pembersihan/perawatan berkala?`
                  );
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-4 py-3 font-bold text-slate-900">
                        {c.customer_code}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <p className="font-semibold text-slate-900">{c.name}</p>
                        <p className="text-xs text-slate-500">
                          WA: {c.whatsapp || "-"}
                        </p>
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-3 text-slate-600">
                        {c.address || "-"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {formatDateID(c.lastServiceDate)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">
                        {formatDateID(c.nextServiceDate)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            SCHEDULE_BADGE[c.scheduleStatus]
                          }`}
                        >
                          {c.scheduleStatus}
                        </span>
                      </td>
                      <td className="tabular-nums whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-800">
                        {formatRupiah(c.totalPaid)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noreferrer"
                              title="Chat WhatsApp"
                              className="rounded-lg border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                            >
                              <MessageCircle className="h-4 w-4" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(c);
                              setShowForm(true);
                            }}
                            title="Edit"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          {confirmDeleteId === c.id ? (
                            <button
                              type="button"
                              onClick={() => handleDelete(c.id)}
                              className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                            >
                              Yakin?
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(c.id)}
                              title="Hapus"
                              className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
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
