"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { computeNextServiceDate, formatRupiah } from "@/lib/finance";
import {
  isLocalPreviewEnabled,
  readPreviewDb,
  writePreviewDb,
  type PreviewDb,
} from "@/lib/preview-store";
import {
  createClient,
  isAllowedOwnerEmail,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import {
  appSettingsSchema,
  cashInSchema,
  cashOutSchema,
  customerSchema,
  serviceOrderSchema,
} from "@/lib/validation";
import type { WorkStatus } from "@/lib/types";

export interface ActionResult {
  ok: boolean;
  message: string;
}

async function getAuthorizedContext(): Promise<
  | {
      ok: true;
      mode: "supabase";
      supabase: Awaited<ReturnType<typeof createClient>>;
      userId: string;
      userEmail: string;
    }
  | {
      ok: true;
      mode: "preview";
      userEmail: string;
    }
  | { ok: false; message: string }
> {
  if (isLocalPreviewEnabled()) {
    return {
      ok: true,
      mode: "preview",
      userEmail: "owner-preview@nuansabening.local",
    };
  }

  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Supabase belum dikonfigurasi." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Sesi berakhir. Silakan login kembali." };
  }

  if (!isAllowedOwnerEmail(user.email)) {
    return { ok: false, message: "Akses ditolak: bukan akun Owner." };
  }

  return {
    ok: true,
    mode: "supabase",
    supabase,
    userId: user.id,
    userEmail: user.email ?? "owner",
  };
}

async function recordAudit(
  supabase: Awaited<ReturnType<typeof createClient>>,
  actorEmail: string,
  action: "CREATE" | "UPDATE" | "DELETE" | "SETTINGS",
  entity: string,
  entityId: string,
  summary: string
) {
  await supabase.from("audit_logs").insert({
    actor_email: actorEmail,
    action,
    entity,
    entity_id: entityId,
    summary,
  });
}

function pushPreviewAudit(
  db: PreviewDb,
  actorEmail: string,
  action: "CREATE" | "UPDATE" | "DELETE" | "SETTINGS",
  entity: string,
  entityId: string,
  summary: string
) {
  db.auditLogs.unshift({
    id: crypto.randomUUID(),
    actor_email: actorEmail,
    action,
    entity,
    entity_id: entityId,
    summary,
    created_at: new Date().toISOString(),
  });
}

function revalidateAll() {
  revalidatePath("/");
  revalidatePath("/pelanggan");
  revalidatePath("/pekerjaan");
  revalidatePath("/kas-masuk");
  revalidatePath("/kas-keluar");
  revalidatePath("/saldo-harian");
  revalidatePath("/pengaturan");
}

export async function loginAction(formData: FormData): Promise<ActionResult> {
  if (isLocalPreviewEnabled()) {
    redirect("/");
  }

  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Konfigurasi Supabase belum diisi." };
  }

  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { ok: false, message: "Email dan password wajib diisi." };
  }

  if (!isAllowedOwnerEmail(email)) {
    return {
      ok: false,
      message: "Email ini tidak terdaftar sebagai Owner aplikasi.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { ok: false, message: "Email atau password salah." };
  }

  redirect("/");
}

export async function logoutAction() {
  if (isLocalPreviewEnabled()) {
    redirect("/setup");
  }
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}

export async function createCustomerAction(
  formData: FormData
): Promise<ActionResult> {
  const ctx = await getAuthorizedContext();
  if (!ctx.ok) return ctx;

  const parsed = customerSchema.safeParse({
    customer_code: formData.get("customer_code"),
    name: formData.get("name"),
    whatsapp: formData.get("whatsapp") ?? "",
    address: formData.get("address") ?? "",
    registered_date: formData.get("registered_date"),
    notes: formData.get("notes") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data pelanggan tidak valid.",
    };
  }

  const codeUpper = parsed.data.customer_code.toUpperCase();

  if (ctx.mode === "preview") {
    const db = await readPreviewDb();
    if (db.customers.some((c) => c.customer_code.toUpperCase() === codeUpper)) {
      return { ok: false, message: `ID Pelanggan ${codeUpper} sudah digunakan.` };
    }
    const id = crypto.randomUUID();
    db.customers.push({
      id,
      ...parsed.data,
      customer_code: codeUpper,
      is_archived: false,
    });
    pushPreviewAudit(
      db,
      ctx.userEmail,
      "CREATE",
      "customers",
      id,
      `Tambah pelanggan ${codeUpper} (${parsed.data.name})`
    );
    await writePreviewDb(db);
    revalidateAll();
    return {
      ok: true,
      message: `Pelanggan ${parsed.data.name} berhasil ditambahkan.`,
    };
  }

  const { data, error } = await ctx.supabase
    .from("customers")
    .insert({
      ...parsed.data,
      customer_code: codeUpper,
    })
    .select("id, customer_code, name")
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        message: `ID Pelanggan ${codeUpper} sudah digunakan.`,
      };
    }
    return { ok: false, message: `Gagal menyimpan pelanggan: ${error.message}` };
  }

  await recordAudit(
    ctx.supabase,
    ctx.userEmail,
    "CREATE",
    "customers",
    data.id,
    `Tambah pelanggan ${data.customer_code} (${data.name})`
  );

  revalidateAll();
  return { ok: true, message: `Pelanggan ${data.name} berhasil ditambahkan.` };
}

export async function updateCustomerAction(
  id: string,
  formData: FormData
): Promise<ActionResult> {
  const ctx = await getAuthorizedContext();
  if (!ctx.ok) return ctx;

  const parsed = customerSchema.safeParse({
    customer_code: formData.get("customer_code"),
    name: formData.get("name"),
    whatsapp: formData.get("whatsapp") ?? "",
    address: formData.get("address") ?? "",
    registered_date: formData.get("registered_date"),
    notes: formData.get("notes") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data pelanggan tidak valid.",
    };
  }

  const codeUpper = parsed.data.customer_code.toUpperCase();

  if (ctx.mode === "preview") {
    const db = await readPreviewDb();
    const idx = db.customers.findIndex((c) => c.id === id);
    if (idx === -1) return { ok: false, message: "Pelanggan tidak ditemukan." };
    db.customers[idx] = {
      ...db.customers[idx],
      ...parsed.data,
      customer_code: codeUpper,
    };
    pushPreviewAudit(
      db,
      ctx.userEmail,
      "UPDATE",
      "customers",
      id,
      `Update pelanggan ${codeUpper} (${parsed.data.name})`
    );
    await writePreviewDb(db);
    revalidateAll();
    return { ok: true, message: "Data pelanggan berhasil diperbarui." };
  }

  const { error } = await ctx.supabase
    .from("customers")
    .update({
      ...parsed.data,
      customer_code: codeUpper,
    })
    .eq("id", id);

  if (error) {
    return { ok: false, message: `Gagal memperbarui pelanggan: ${error.message}` };
  }

  await recordAudit(
    ctx.supabase,
    ctx.userEmail,
    "UPDATE",
    "customers",
    id,
    `Update pelanggan ${codeUpper} (${parsed.data.name})`
  );

  revalidateAll();
  return { ok: true, message: "Data pelanggan berhasil diperbarui." };
}

export async function deleteCustomerAction(id: string): Promise<ActionResult> {
  const ctx = await getAuthorizedContext();
  if (!ctx.ok) return ctx;

  if (ctx.mode === "preview") {
    const db = await readPreviewDb();
    if (db.orders.some((o) => o.customer_id === id)) {
      return {
        ok: false,
        message:
          "Pelanggan sudah memiliki riwayat order/tagihan sehingga tidak dapat dihapus.",
      };
    }
    db.customers = db.customers.filter((c) => c.id !== id);
    pushPreviewAudit(
      db,
      ctx.userEmail,
      "DELETE",
      "customers",
      id,
      `Hapus pelanggan ID ${id}`
    );
    await writePreviewDb(db);
    revalidateAll();
    return { ok: true, message: "Pelanggan berhasil dihapus." };
  }

  const { count } = await ctx.supabase
    .from("service_orders")
    .select("id", { count: "exact", head: true })
    .eq("customer_id", id);

  if ((count ?? 0) > 0) {
    return {
      ok: false,
      message:
        "Pelanggan sudah memiliki riwayat order/tagihan sehingga tidak dapat dihapus.",
    };
  }

  const { error } = await ctx.supabase.from("customers").delete().eq("id", id);
  if (error) {
    return { ok: false, message: `Gagal menghapus pelanggan: ${error.message}` };
  }

  await recordAudit(
    ctx.supabase,
    ctx.userEmail,
    "DELETE",
    "customers",
    id,
    `Hapus pelanggan ID ${id}`
  );

  revalidateAll();
  return { ok: true, message: "Pelanggan berhasil dihapus." };
}

export async function createOrderAction(
  formData: FormData
): Promise<ActionResult> {
  const ctx = await getAuthorizedContext();
  if (!ctx.ok) return ctx;

  const parsed = serviceOrderSchema.safeParse({
    invoice_no: formData.get("invoice_no"),
    customer_id: formData.get("customer_id"),
    service_date: formData.get("service_date"),
    service_type: formData.get("service_type"),
    bill_amount: formData.get("bill_amount"),
    work_status: formData.get("work_status"),
    notes: formData.get("notes") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data order tidak valid.",
    };
  }

  const invUpper = parsed.data.invoice_no.toUpperCase();

  if (ctx.mode === "preview") {
    const db = await readPreviewDb();
    if (db.orders.some((o) => o.invoice_no.toUpperCase() === invUpper)) {
      return { ok: false, message: `Nomor tagihan ${invUpper} sudah ada.` };
    }
    const nextDate = computeNextServiceDate(
      parsed.data.service_date,
      parsed.data.work_status,
      db.settings.maintenance_interval_months
    );
    const id = crypto.randomUUID();
    db.orders.push({
      id,
      ...parsed.data,
      invoice_no: invUpper,
      next_service_date: nextDate,
    });
    pushPreviewAudit(
      db,
      ctx.userEmail,
      "CREATE",
      "service_orders",
      id,
      `Buat order ${invUpper} (${parsed.data.service_type} - ${formatRupiah(parsed.data.bill_amount)})`
    );
    await writePreviewDb(db);
    revalidateAll();
    return { ok: true, message: `Order ${invUpper} berhasil dibuat.` };
  }

  const { data: settings } = await ctx.supabase
    .from("app_settings")
    .select("maintenance_interval_months")
    .eq("id", 1)
    .maybeSingle();

  const intervalMonths = settings?.maintenance_interval_months ?? 3;
  const nextDate = computeNextServiceDate(
    parsed.data.service_date,
    parsed.data.work_status,
    intervalMonths
  );

  const { data, error } = await ctx.supabase
    .from("service_orders")
    .insert({
      ...parsed.data,
      invoice_no: invUpper,
      next_service_date: nextDate,
    })
    .select("id, invoice_no")
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        message: `Nomor tagihan ${invUpper} sudah ada.`,
      };
    }
    return { ok: false, message: `Gagal membuat order: ${error.message}` };
  }

  await recordAudit(
    ctx.supabase,
    ctx.userEmail,
    "CREATE",
    "service_orders",
    data.id,
    `Buat order ${data.invoice_no} (${parsed.data.service_type} - ${formatRupiah(parsed.data.bill_amount)})`
  );

  revalidateAll();
  return { ok: true, message: `Order ${data.invoice_no} berhasil dibuat.` };
}

export async function updateOrderStatusAction(
  orderId: string,
  workStatus: WorkStatus
): Promise<ActionResult> {
  const ctx = await getAuthorizedContext();
  if (!ctx.ok) return ctx;

  if (ctx.mode === "preview") {
    const db = await readPreviewDb();
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) return { ok: false, message: "Order tidak ditemukan." };
    order.work_status = workStatus;
    order.next_service_date = computeNextServiceDate(
      order.service_date,
      workStatus,
      db.settings.maintenance_interval_months
    );
    pushPreviewAudit(
      db,
      ctx.userEmail,
      "UPDATE",
      "service_orders",
      orderId,
      `Ubah status ${order.invoice_no} menjadi ${workStatus}`
    );
    await writePreviewDb(db);
    revalidateAll();
    return {
      ok: true,
      message: `Status ${order.invoice_no} diubah ke ${workStatus}.`,
    };
  }

  const { data: order, error: fetchErr } = await ctx.supabase
    .from("service_orders")
    .select("id, invoice_no, service_date")
    .eq("id", orderId)
    .single();

  if (fetchErr || !order) {
    return { ok: false, message: "Order tidak ditemukan." };
  }

  const { data: settings } = await ctx.supabase
    .from("app_settings")
    .select("maintenance_interval_months")
    .eq("id", 1)
    .maybeSingle();

  const intervalMonths = settings?.maintenance_interval_months ?? 3;
  const nextDate = computeNextServiceDate(
    order.service_date,
    workStatus,
    intervalMonths
  );

  const { error } = await ctx.supabase
    .from("service_orders")
    .update({
      work_status: workStatus,
      next_service_date: nextDate,
    })
    .eq("id", orderId);

  if (error) {
    return { ok: false, message: `Gagal mengubah status: ${error.message}` };
  }

  await recordAudit(
    ctx.supabase,
    ctx.userEmail,
    "UPDATE",
    "service_orders",
    orderId,
    `Ubah status ${order.invoice_no} menjadi ${workStatus}`
  );

  revalidateAll();
  return { ok: true, message: `Status ${order.invoice_no} diubah ke ${workStatus}.` };
}

export async function deleteOrderAction(orderId: string): Promise<ActionResult> {
  const ctx = await getAuthorizedContext();
  if (!ctx.ok) return ctx;

  if (ctx.mode === "preview") {
    const db = await readPreviewDb();
    const hasLink =
      db.cashIn.some((x) => x.order_id === orderId) ||
      db.cashOut.some((x) => x.order_id === orderId);
    if (hasLink) {
      return {
        ok: false,
        message:
          "Order sudah terhubung ke transaksi Kas Masuk/Keluar. Hapus transaksinya dulu sebelum menghapus order.",
      };
    }
    db.orders = db.orders.filter((o) => o.id !== orderId);
    pushPreviewAudit(
      db,
      ctx.userEmail,
      "DELETE",
      "service_orders",
      orderId,
      `Hapus order ID ${orderId}`
    );
    await writePreviewDb(db);
    revalidateAll();
    return { ok: true, message: "Order berhasil dihapus." };
  }

  const [{ count: inCount }, { count: outCount }] = await Promise.all([
    ctx.supabase
      .from("cash_in_transactions")
      .select("id", { count: "exact", head: true })
      .eq("order_id", orderId),
    ctx.supabase
      .from("cash_out_transactions")
      .select("id", { count: "exact", head: true })
      .eq("order_id", orderId),
  ]);

  if ((inCount ?? 0) > 0 || (outCount ?? 0) > 0) {
    return {
      ok: false,
      message:
        "Order sudah terhubung ke transaksi Kas Masuk/Keluar. Hapus transaksinya dulu sebelum menghapus order.",
    };
  }

  const { error } = await ctx.supabase
    .from("service_orders")
    .delete()
    .eq("id", orderId);

  if (error) {
    return { ok: false, message: `Gagal menghapus order: ${error.message}` };
  }

  await recordAudit(
    ctx.supabase,
    ctx.userEmail,
    "DELETE",
    "service_orders",
    orderId,
    `Hapus order ID ${orderId}`
  );

  revalidateAll();
  return { ok: true, message: "Order berhasil dihapus." };
}

export async function createCashInAction(
  formData: FormData
): Promise<ActionResult> {
  const ctx = await getAuthorizedContext();
  if (!ctx.ok) return ctx;

  const rawOrderId = String(formData.get("order_id") ?? "").trim();
  const parsed = cashInSchema.safeParse({
    transaction_date: formData.get("transaction_date"),
    source_type: formData.get("source_type"),
    order_id: rawOrderId ? rawOrderId : null,
    amount: formData.get("amount"),
    payment_method: formData.get("payment_method"),
    notes: formData.get("notes") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data kas masuk tidak valid.",
    };
  }

  const orderId =
    parsed.data.source_type === "Pembayaran Tagihan"
      ? parsed.data.order_id ?? null
      : null;

  if (ctx.mode === "preview") {
    const db = await readPreviewDb();
    if (orderId) {
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) return { ok: false, message: "Tagihan tidak ditemukan." };
      const alreadyPaid = db.cashIn
        .filter((x) => x.order_id === orderId)
        .reduce((s, x) => s + Number(x.amount), 0);
      const remaining = Math.max(order.bill_amount - alreadyPaid, 0);
      if (parsed.data.amount > remaining) {
        return {
          ok: false,
          message: `Nominal melebihi sisa tagihan ${order.invoice_no} (${formatRupiah(remaining)}).`,
        };
      }
    }
    const id = crypto.randomUUID();
    db.cashIn.push({
      id,
      transaction_date: parsed.data.transaction_date,
      source_type: parsed.data.source_type,
      order_id: orderId,
      amount: parsed.data.amount,
      payment_method: parsed.data.payment_method,
      notes: parsed.data.notes,
    });
    pushPreviewAudit(
      db,
      ctx.userEmail,
      "CREATE",
      "cash_in_transactions",
      id,
      `Kas Masuk ${formatRupiah(parsed.data.amount)} (${parsed.data.source_type}) tgl ${parsed.data.transaction_date}`
    );
    await writePreviewDb(db);
    revalidateAll();
    return { ok: true, message: "Kas masuk berhasil dicatat." };
  }

  if (orderId) {
    const [{ data: order }, { data: existingPayments }] = await Promise.all([
      ctx.supabase
        .from("service_orders")
        .select("id, invoice_no, bill_amount")
        .eq("id", orderId)
        .single(),
      ctx.supabase
        .from("cash_in_transactions")
        .select("amount")
        .eq("order_id", orderId),
    ]);

    if (!order) {
      return { ok: false, message: "Tagihan tidak ditemukan." };
    }

    const alreadyPaid = (existingPayments ?? []).reduce(
      (s, x) => s + Number(x.amount),
      0
    );
    const remaining = Math.max(Number(order.bill_amount) - alreadyPaid, 0);

    if (parsed.data.amount > remaining) {
      return {
        ok: false,
        message: `Nominal melebihi sisa tagihan ${order.invoice_no} (${formatRupiah(remaining)}).`,
      };
    }
  }

  const { data, error } = await ctx.supabase
    .from("cash_in_transactions")
    .insert({
      transaction_date: parsed.data.transaction_date,
      source_type: parsed.data.source_type,
      order_id: orderId,
      amount: parsed.data.amount,
      payment_method: parsed.data.payment_method,
      notes: parsed.data.notes,
      created_by: ctx.userId,
    })
    .select("id")
    .single();

  if (error) {
    return { ok: false, message: `Gagal mencatat kas masuk: ${error.message}` };
  }

  await recordAudit(
    ctx.supabase,
    ctx.userEmail,
    "CREATE",
    "cash_in_transactions",
    data.id,
    `Kas Masuk ${formatRupiah(parsed.data.amount)} (${parsed.data.source_type}) tgl ${parsed.data.transaction_date}`
  );

  revalidateAll();
  return { ok: true, message: "Kas masuk berhasil dicatat." };
}

export async function deleteCashInAction(id: string): Promise<ActionResult> {
  const ctx = await getAuthorizedContext();
  if (!ctx.ok) return ctx;

  if (ctx.mode === "preview") {
    const db = await readPreviewDb();
    const existing = db.cashIn.find((x) => x.id === id);
    db.cashIn = db.cashIn.filter((x) => x.id !== id);
    pushPreviewAudit(
      db,
      ctx.userEmail,
      "DELETE",
      "cash_in_transactions",
      id,
      `Hapus Kas Masuk ${existing ? formatRupiah(existing.amount) : id}`
    );
    await writePreviewDb(db);
    revalidateAll();
    return { ok: true, message: "Transaksi kas masuk berhasil dihapus." };
  }

  const { data: existing } = await ctx.supabase
    .from("cash_in_transactions")
    .select("amount, transaction_date")
    .eq("id", id)
    .maybeSingle();

  const { error } = await ctx.supabase
    .from("cash_in_transactions")
    .delete()
    .eq("id", id);

  if (error) {
    return { ok: false, message: `Gagal menghapus kas masuk: ${error.message}` };
  }

  await recordAudit(
    ctx.supabase,
    ctx.userEmail,
    "DELETE",
    "cash_in_transactions",
    id,
    `Hapus Kas Masuk ${existing ? formatRupiah(existing.amount) : id} (${existing?.transaction_date ?? ""})`
  );

  revalidateAll();
  return { ok: true, message: "Transaksi kas masuk berhasil dihapus." };
}

export async function createCashOutAction(
  formData: FormData
): Promise<ActionResult> {
  const ctx = await getAuthorizedContext();
  if (!ctx.ok) return ctx;

  const rawOrderId = String(formData.get("order_id") ?? "").trim();
  const parsed = cashOutSchema.safeParse({
    transaction_date: formData.get("transaction_date"),
    category: formData.get("category"),
    order_id: rawOrderId ? rawOrderId : null,
    item_name: formData.get("item_name"),
    qty: formData.get("qty"),
    unit: formData.get("unit") ?? "",
    recipient_or_pic: formData.get("recipient_or_pic") ?? "",
    amount: formData.get("amount"),
    payment_method: formData.get("payment_method"),
    notes: formData.get("notes") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data kas keluar tidak valid.",
    };
  }

  if (ctx.mode === "preview") {
    const db = await readPreviewDb();
    const id = crypto.randomUUID();
    db.cashOut.push({
      id,
      transaction_date: parsed.data.transaction_date,
      category: parsed.data.category,
      order_id: parsed.data.order_id ?? null,
      item_name: parsed.data.item_name,
      qty: parsed.data.qty,
      unit: parsed.data.unit,
      recipient_or_pic: parsed.data.recipient_or_pic,
      amount: parsed.data.amount,
      payment_method: parsed.data.payment_method,
      notes: parsed.data.notes,
    });
    pushPreviewAudit(
      db,
      ctx.userEmail,
      "CREATE",
      "cash_out_transactions",
      id,
      `Kas Keluar ${formatRupiah(parsed.data.amount)} - ${parsed.data.item_name} (${parsed.data.category})`
    );
    await writePreviewDb(db);
    revalidateAll();
    return { ok: true, message: "Kas keluar berhasil dicatat." };
  }

  const { data, error } = await ctx.supabase
    .from("cash_out_transactions")
    .insert({
      transaction_date: parsed.data.transaction_date,
      category: parsed.data.category,
      order_id: parsed.data.order_id ?? null,
      item_name: parsed.data.item_name,
      qty: parsed.data.qty,
      unit: parsed.data.unit,
      recipient_or_pic: parsed.data.recipient_or_pic,
      amount: parsed.data.amount,
      payment_method: parsed.data.payment_method,
      notes: parsed.data.notes,
      created_by: ctx.userId,
    })
    .select("id")
    .single();

  if (error) {
    return { ok: false, message: `Gagal mencatat kas keluar: ${error.message}` };
  }

  await recordAudit(
    ctx.supabase,
    ctx.userEmail,
    "CREATE",
    "cash_out_transactions",
    data.id,
    `Kas Keluar ${formatRupiah(parsed.data.amount)} - ${parsed.data.item_name} (${parsed.data.category})`
  );

  revalidateAll();
  return { ok: true, message: "Kas keluar berhasil dicatat." };
}

export async function deleteCashOutAction(id: string): Promise<ActionResult> {
  const ctx = await getAuthorizedContext();
  if (!ctx.ok) return ctx;

  if (ctx.mode === "preview") {
    const db = await readPreviewDb();
    const existing = db.cashOut.find((x) => x.id === id);
    db.cashOut = db.cashOut.filter((x) => x.id !== id);
    pushPreviewAudit(
      db,
      ctx.userEmail,
      "DELETE",
      "cash_out_transactions",
      id,
      `Hapus Kas Keluar ${existing ? `${existing.item_name} (${formatRupiah(existing.amount)})` : id}`
    );
    await writePreviewDb(db);
    revalidateAll();
    return { ok: true, message: "Transaksi kas keluar berhasil dihapus." };
  }

  const { data: existing } = await ctx.supabase
    .from("cash_out_transactions")
    .select("item_name, amount, transaction_date")
    .eq("id", id)
    .maybeSingle();

  const { error } = await ctx.supabase
    .from("cash_out_transactions")
    .delete()
    .eq("id", id);

  if (error) {
    return { ok: false, message: `Gagal menghapus kas keluar: ${error.message}` };
  }

  await recordAudit(
    ctx.supabase,
    ctx.userEmail,
    "DELETE",
    "cash_out_transactions",
    id,
    `Hapus Kas Keluar ${existing ? `${existing.item_name} (${formatRupiah(existing.amount)})` : id}`
  );

  revalidateAll();
  return { ok: true, message: "Transaksi kas keluar berhasil dihapus." };
}

export async function updateSettingsAction(
  formData: FormData
): Promise<ActionResult> {
  const ctx = await getAuthorizedContext();
  if (!ctx.ok) return ctx;

  const parsed = appSettingsSchema.safeParse({
    business_name: formData.get("business_name"),
    opening_balance: formData.get("opening_balance"),
    opening_date: formData.get("opening_date"),
    initial_cleaning_price: formData.get("initial_cleaning_price"),
    periodic_cleaning_price: formData.get("periodic_cleaning_price"),
    maintenance_interval_months: formData.get("maintenance_interval_months"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Pengaturan tidak valid.",
    };
  }

  if (ctx.mode === "preview") {
    const db = await readPreviewDb();
    db.settings = { id: 1, ...parsed.data };
    pushPreviewAudit(
      db,
      ctx.userEmail,
      "SETTINGS",
      "app_settings",
      "1",
      `Update pengaturan: Saldo Awal ${formatRupiah(parsed.data.opening_balance)}`
    );
    await writePreviewDb(db);
    revalidateAll();
    return { ok: true, message: "Pengaturan berhasil disimpan." };
  }

  const { error } = await ctx.supabase.from("app_settings").upsert({
    id: 1,
    ...parsed.data,
  });

  if (error) {
    return { ok: false, message: `Gagal menyimpan pengaturan: ${error.message}` };
  }

  await recordAudit(
    ctx.supabase,
    ctx.userEmail,
    "SETTINGS",
    "app_settings",
    "1",
    `Update pengaturan: Saldo Awal ${formatRupiah(parsed.data.opening_balance)}`
  );

  revalidateAll();
  return { ok: true, message: "Pengaturan berhasil disimpan." };
}
