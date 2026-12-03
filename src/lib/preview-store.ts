import fs from "fs";
import path from "path";
import crypto from "crypto";
import type {
  AppSettings,
  AuditLog,
  CashInTransaction,
  CashOutTransaction,
  Customer,
  ServiceOrder,
} from "./types";

export interface PreviewDb {
  settings: AppSettings;
  customers: Customer[];
  orders: ServiceOrder[];
  cashIn: CashInTransaction[];
  cashOut: CashOutTransaction[];
  auditLogs: AuditLog[];
}

const PREVIEW_FILE =
  process.env.VERCEL === "1"
    ? path.join("/tmp", "nuansa-bening-preview.json")
    : path.join(process.cwd(), ".preview-db.json");

export function isLocalPreviewEnabled(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const supabaseReady = Boolean(
    url &&
      key &&
      !url.includes("your-project-ref") &&
      !key.includes("your-supabase-anon-key")
  );
  return !supabaseReady && process.env.ENABLE_LOCAL_PREVIEW === "true";
}

function getInitialPreviewDb(): PreviewDb {
  const c1 = "11111111-1111-4111-8111-111111111101";
  const c2 = "11111111-1111-4111-8111-111111111102";
  const c3 = "11111111-1111-4111-8111-111111111103";
  const c4 = "11111111-1111-4111-8111-111111111104";
  const c5 = "11111111-1111-4111-8111-111111111105";
  const c6 = "11111111-1111-4111-8111-111111111106";

  const o1 = "22222222-2222-4222-8222-222222222201";
  const o2 = "22222222-2222-4222-8222-222222222202";
  const o3 = "22222222-2222-4222-8222-222222222203";

  return {
    settings: {
      id: 1,
      business_name: "Nuansa Bening",
      opening_balance: 0,
      opening_date: "2026-12-01",
      initial_cleaning_price: 500000,
      periodic_cleaning_price: 100000,
      maintenance_interval_months: 3,
    },
    customers: [
      {
        id: c1,
        customer_code: "T001",
        name: "Jon",
        whatsapp: "08",
        address: "Laweyan",
        registered_date: "2026-12-01",
        notes: "Migrasi dari Excel - lengkapi no WA",
        is_archived: false,
      },
      {
        id: c2,
        customer_code: "T002",
        name: "Bu Tia",
        whatsapp: "08",
        address: "Kartini",
        registered_date: "2026-12-01",
        notes: "Migrasi dari Excel - lengkapi no WA",
        is_archived: false,
      },
      {
        id: c3,
        customer_code: "T003",
        name: "Bu Bandi",
        whatsapp: "08",
        address: "Jl. Priksan, Gg. Panda",
        registered_date: "2026-12-01",
        notes: "Migrasi dari Excel - lengkapi no WA",
        is_archived: false,
      },
      {
        id: c4,
        customer_code: "T004",
        name: "Pak Purwo",
        whatsapp: "08",
        address: "Jl. Mastrip",
        registered_date: "2026-12-02",
        notes: "Belum ada order",
        is_archived: false,
      },
      {
        id: c5,
        customer_code: "T005",
        name: "Butik Indra",
        whatsapp: "08",
        address: "STI",
        registered_date: "2026-12-02",
        notes: "Belum ada order",
        is_archived: false,
      },
      {
        id: c6,
        customer_code: "T006",
        name: "Indra",
        whatsapp: "08",
        address: "Kedung Asem",
        registered_date: "2026-12-02",
        notes: "Belum ada order",
        is_archived: false,
      },
    ],
    orders: [
      {
        id: o1,
        invoice_no: "INV-001",
        customer_id: c1,
        service_date: "2026-12-01",
        service_type: "Perawatan Berkala",
        bill_amount: 100000,
        work_status: "Selesai",
        next_service_date: "2027-03-01",
        notes: "Data contoh Excel",
      },
      {
        id: o2,
        invoice_no: "INV-002",
        customer_id: c2,
        service_date: "2026-12-01",
        service_type: "Perawatan Berkala",
        bill_amount: 100000,
        work_status: "Selesai",
        next_service_date: "2027-03-01",
        notes: "Data contoh Excel",
      },
      {
        id: o3,
        invoice_no: "INV-003",
        customer_id: c3,
        service_date: "2026-12-01",
        service_type: "Pembersihan Awal",
        bill_amount: 500000,
        work_status: "Selesai",
        next_service_date: "2027-03-01",
        notes: "Data contoh Excel",
      },
    ],
    cashIn: [
      {
        id: crypto.randomUUID(),
        transaction_date: "2026-12-01",
        source_type: "Pembayaran Tagihan",
        order_id: o1,
        amount: 100000,
        payment_method: "Tunai",
        notes: "Pelunasan INV-001 (Jon)",
      },
      {
        id: crypto.randomUUID(),
        transaction_date: "2026-12-01",
        source_type: "Pembayaran Tagihan",
        order_id: o2,
        amount: 100000,
        payment_method: "Tunai",
        notes: "Pelunasan INV-002 (Bu Tia)",
      },
      {
        id: crypto.randomUUID(),
        transaction_date: "2026-12-01",
        source_type: "Pembayaran Tagihan",
        order_id: o3,
        amount: 500000,
        payment_method: "Tunai",
        notes: "Pelunasan INV-003 (Bu Bandi)",
      },
    ],
    cashOut: [
      {
        id: crypto.randomUUID(),
        transaction_date: "2026-12-01",
        category: "Biaya Lapangan / BBM",
        order_id: o1,
        item_name: "BBM",
        qty: null,
        unit: "",
        recipient_or_pic: "",
        amount: 45000,
        payment_method: "Tunai",
        notes: "Biaya lapangan INV-001",
      },
      {
        id: crypto.randomUUID(),
        transaction_date: "2026-12-01",
        category: "Fee / Komisi Teknisi",
        order_id: o2,
        item_name: "Fee Om Salam",
        qty: null,
        unit: "",
        recipient_or_pic: "Om Salam",
        amount: 10000,
        payment_method: "Tunai",
        notes: "Fee pekerjaan INV-002",
      },
      {
        id: crypto.randomUUID(),
        transaction_date: "2026-12-01",
        category: "Biaya Lapangan / BBM",
        order_id: o3,
        item_name: "Dapur",
        qty: null,
        unit: "",
        recipient_or_pic: "",
        amount: 150000,
        payment_method: "Tunai",
        notes: "Keperluan lapangan INV-003",
      },
      {
        id: crypto.randomUUID(),
        transaction_date: "2026-12-01",
        category: "Operasional / Lainnya",
        order_id: null,
        item_name: "Kas",
        qty: null,
        unit: "",
        recipient_or_pic: "",
        amount: 50000,
        payment_method: "Tunai",
        notes: "Migrasi Excel (diberi tgl 1 Des agar sinkron)",
      },
      {
        id: crypto.randomUUID(),
        transaction_date: "2026-12-01",
        category: "Operasional / Lainnya",
        order_id: null,
        item_name: "Rekreasi",
        qty: null,
        unit: "",
        recipient_or_pic: "",
        amount: 10000,
        payment_method: "Tunai",
        notes: "Migrasi Excel",
      },
      {
        id: crypto.randomUUID(),
        transaction_date: "2026-12-01",
        category: "Gaji Karyawan",
        order_id: null,
        item_name: "Gaji Ahmad",
        qty: null,
        unit: "",
        recipient_or_pic: "Ahmad",
        amount: 30000,
        payment_method: "Tunai",
        notes: "Migrasi Excel",
      },
      {
        id: crypto.randomUUID(),
        transaction_date: "2026-12-01",
        category: "Pembelian Bahan / Obat",
        order_id: null,
        item_name: "Obat Biru",
        qty: 2,
        unit: "pcs",
        recipient_or_pic: "",
        amount: 40000,
        payment_method: "Tunai",
        notes: "Migrasi Excel",
      },
      {
        id: crypto.randomUUID(),
        transaction_date: "2026-12-01",
        category: "Pembelian Bahan / Obat",
        order_id: null,
        item_name: "Obat Kuning",
        qty: 2,
        unit: "pcs",
        recipient_or_pic: "",
        amount: 26000,
        payment_method: "Tunai",
        notes: "Migrasi Excel",
      },
      {
        id: crypto.randomUUID(),
        transaction_date: "2026-12-01",
        category: "Pembelian Bahan / Obat",
        order_id: null,
        item_name: "Obat Bening",
        qty: 1,
        unit: "pcs",
        recipient_or_pic: "",
        amount: 43000,
        payment_method: "Tunai",
        notes: "Migrasi Excel",
      },
      {
        id: crypto.randomUUID(),
        transaction_date: "2026-12-01",
        category: "Kasbon Karyawan",
        order_id: null,
        item_name: "Kasbon Erik",
        qty: null,
        unit: "",
        recipient_or_pic: "Erik",
        amount: 46000,
        payment_method: "Tunai",
        notes: "Migrasi Excel",
      },
    ],
    auditLogs: [
      {
        id: crypto.randomUUID(),
        actor_email: "owner-preview@nuansabening.local",
        action: "CREATE",
        entity: "seed",
        entity_id: "excel",
        summary:
          "Data awal dimuat dari Rekap Nuansa Bening Desember Final.xlsx",
        created_at: new Date().toISOString(),
      },
    ],
  };
}

export function readPreviewDb(): PreviewDb {
  if (!fs.existsSync(PREVIEW_FILE)) {
    const initial = getInitialPreviewDb();
    fs.writeFileSync(PREVIEW_FILE, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
  const raw = fs.readFileSync(PREVIEW_FILE, "utf8");
  return JSON.parse(raw) as PreviewDb;
}

export function writePreviewDb(db: PreviewDb) {
  fs.writeFileSync(PREVIEW_FILE, JSON.stringify(db, null, 2), "utf8");
}
