import { describe, expect, it } from "vitest";
import {
  addMonthsISODate,
  computeDailyLedger,
  computeMonthlyProfitSummary,
  computeNextServiceDate,
  computePaymentStatus,
  computeScheduleStatus,
  enrichCustomers,
  enrichOrders,
  formatWhatsAppUrl,
  generateNextCode,
} from "../finance";
import { cashInSchema, cashOutSchema, customerSchema } from "../validation";
import {
  decodePreviewDb,
  encodePreviewDb,
  getInitialPreviewDb,
} from "../preview-store";
import type {
  CashInTransaction,
  CashOutTransaction,
  Customer,
  ServiceOrder,
} from "../types";

describe("Nuansa Bening Business Logic & QA Rules", () => {
  it("computes next service date +3 months only when status is Selesai", () => {
    expect(computeNextServiceDate("2026-12-01", "Selesai", 3)).toBe(
      "2027-03-01"
    );
    expect(computeNextServiceDate("2026-11-30", "Selesai", 3)).toBe(
      "2027-02-28"
    );
    expect(computeNextServiceDate("2026-12-01", "Terjadwal", 3)).toBeNull();
    expect(computeNextServiceDate("2026-12-01", "Dikerjakan", 3)).toBeNull();
    expect(computeNextServiceDate("2026-12-01", "Batal", 3)).toBeNull();
    expect(addMonthsISODate("2026-01-31", 1)).toBe("2026-02-28");
  });

  it("computes payment statuses accurately for full, partial, and unpaid bills", () => {
    expect(computePaymentStatus(500000, 0)).toBe("Belum Dibayar");
    expect(computePaymentStatus(500000, 200000)).toBe("Sebagian");
    expect(computePaymentStatus(500000, 500000)).toBe("Lunas");
  });

  it("reproduces exact Excel net profit & daily ledger reconciliation (Rp 700k - Rp 450k = Rp 250k)", () => {
    const customers: Customer[] = [
      {
        id: "c1",
        customer_code: "T001",
        name: "Jon",
        whatsapp: "08",
        address: "Laweyan",
        registered_date: "2026-12-01",
        notes: "",
        is_archived: false,
      },
      {
        id: "c2",
        customer_code: "T002",
        name: "Bu Tia",
        whatsapp: "08",
        address: "Kartini",
        registered_date: "2026-12-01",
        notes: "",
        is_archived: false,
      },
      {
        id: "c3",
        customer_code: "T003",
        name: "Bu Bandi",
        whatsapp: "08",
        address: "Jl. Priksan",
        registered_date: "2026-12-01",
        notes: "",
        is_archived: false,
      },
      {
        id: "c4",
        customer_code: "T004",
        name: "Pak Purwo",
        whatsapp: "081234567890",
        address: "Jl. Mastrip",
        registered_date: "2026-12-02",
        notes: "",
        is_archived: false,
      },
    ];

    const orders: ServiceOrder[] = [
      {
        id: "o1",
        invoice_no: "INV-001",
        customer_id: "c1",
        service_date: "2026-12-01",
        service_type: "Perawatan Berkala",
        bill_amount: 100000,
        work_status: "Selesai",
        next_service_date: "2027-03-01",
        notes: "",
      },
      {
        id: "o2",
        invoice_no: "INV-002",
        customer_id: "c2",
        service_date: "2026-12-01",
        service_type: "Perawatan Berkala",
        bill_amount: 100000,
        work_status: "Selesai",
        next_service_date: "2027-03-01",
        notes: "",
      },
      {
        id: "o3",
        invoice_no: "INV-003",
        customer_id: "c3",
        service_date: "2026-12-01",
        service_type: "Pembersihan Awal",
        bill_amount: 500000,
        work_status: "Selesai",
        next_service_date: "2027-03-01",
        notes: "",
      },
    ];

    const cashIn: CashInTransaction[] = [
      {
        id: "in1",
        transaction_date: "2026-12-01",
        source_type: "Pembayaran Tagihan",
        order_id: "o1",
        amount: 100000,
        payment_method: "Tunai",
        notes: "",
      },
      {
        id: "in2",
        transaction_date: "2026-12-01",
        source_type: "Pembayaran Tagihan",
        order_id: "o2",
        amount: 100000,
        payment_method: "Tunai",
        notes: "",
      },
      {
        id: "in3",
        transaction_date: "2026-12-01",
        source_type: "Pembayaran Tagihan",
        order_id: "o3",
        amount: 500000,
        payment_method: "Tunai",
        notes: "",
      },
    ];

    const cashOut: CashOutTransaction[] = [
      {
        id: "out1",
        transaction_date: "2026-12-01",
        category: "Biaya Lapangan / BBM",
        order_id: "o1",
        item_name: "BBM",
        qty: null,
        unit: "",
        recipient_or_pic: "",
        amount: 45000,
        payment_method: "Tunai",
        notes: "",
      },
      {
        id: "out2",
        transaction_date: "2026-12-01",
        category: "Fee / Komisi Teknisi",
        order_id: "o2",
        item_name: "Om Salam",
        qty: null,
        unit: "",
        recipient_or_pic: "Om Salam",
        amount: 10000,
        payment_method: "Tunai",
        notes: "",
      },
      {
        id: "out3",
        transaction_date: "2026-12-01",
        category: "Biaya Lapangan / BBM",
        order_id: "o3",
        item_name: "Dapur",
        qty: null,
        unit: "",
        recipient_or_pic: "",
        amount: 150000,
        payment_method: "Tunai",
        notes: "",
      },
      {
        id: "out4",
        transaction_date: "2026-12-01",
        category: "Operasional / Lainnya",
        order_id: null,
        item_name: "Kas",
        qty: null,
        unit: "",
        recipient_or_pic: "",
        amount: 50000,
        payment_method: "Tunai",
        notes: "",
      },
      {
        id: "out5",
        transaction_date: "2026-12-01",
        category: "Operasional / Lainnya",
        order_id: null,
        item_name: "Rekreasi",
        qty: null,
        unit: "",
        recipient_or_pic: "",
        amount: 10000,
        payment_method: "Tunai",
        notes: "",
      },
      {
        id: "out6",
        transaction_date: "2026-12-01",
        category: "Gaji Karyawan",
        order_id: null,
        item_name: "Gaji Ahmad",
        qty: null,
        unit: "",
        recipient_or_pic: "Ahmad",
        amount: 30000,
        payment_method: "Tunai",
        notes: "",
      },
      {
        id: "out7",
        transaction_date: "2026-12-01",
        category: "Pembelian Bahan / Obat",
        order_id: null,
        item_name: "Obat Biru",
        qty: 2,
        unit: "pcs",
        recipient_or_pic: "",
        amount: 40000,
        payment_method: "Tunai",
        notes: "",
      },
      {
        id: "out8",
        transaction_date: "2026-12-01",
        category: "Pembelian Bahan / Obat",
        order_id: null,
        item_name: "Obat Kuning",
        qty: 2,
        unit: "pcs",
        recipient_or_pic: "",
        amount: 26000,
        payment_method: "Tunai",
        notes: "",
      },
      {
        id: "out9",
        transaction_date: "2026-12-01",
        category: "Pembelian Bahan / Obat",
        order_id: null,
        item_name: "Obat Bening",
        qty: 1,
        unit: "pcs",
        recipient_or_pic: "",
        amount: 43000,
        payment_method: "Tunai",
        notes: "",
      },
      {
        id: "out10",
        transaction_date: "2026-12-01",
        category: "Kasbon Karyawan",
        order_id: null,
        item_name: "Kasbon Erik",
        qty: null,
        unit: "",
        recipient_or_pic: "Erik",
        amount: 46000,
        payment_method: "Tunai",
        notes: "",
      },
    ];

    const orderSummaries = enrichOrders(orders, customers, cashIn, cashOut);
    expect(orderSummaries[0].netProfit).toBe(55000); // 100k - 45k
    expect(orderSummaries[1].netProfit).toBe(90000); // 100k - 10k
    expect(orderSummaries[2].netProfit).toBe(350000); // 500k - 150k

    const ledger = computeDailyLedger(0, cashIn, cashOut);
    expect(ledger.totalCashIn).toBe(700000);
    expect(ledger.totalCashOut).toBe(450000);
    expect(ledger.currentBalance).toBe(250000);
    expect(ledger.rows[0].closingBalance).toBe(250000);

    const monthly = computeMonthlyProfitSummary("2026-12", cashIn, cashOut);
    expect(monthly.netProfit).toBe(250000);
    expect(monthly.grossJobProfit).toBe(495000); // 700k - 205k
    expect(monthly.operatingCost).toBe(245000);

    const enrichedCust = enrichCustomers(customers, orderSummaries, "2027-02-25");
    expect(enrichedCust.find((c) => c.customer_code === "T001")?.scheduleStatus).toBe(
      "Segera"
    );
    expect(enrichedCust.find((c) => c.customer_code === "T004")?.scheduleStatus).toBe(
      "Belum ada jadwal"
    );
  });

  it("evaluates schedule statuses and WhatsApp normalization properly", () => {
    expect(computeScheduleStatus(null, "2026-12-03")).toBe("Belum ada jadwal");
    expect(computeScheduleStatus("2026-12-02", "2026-12-03")).toBe(
      "Lewat jadwal"
    );
    expect(computeScheduleStatus("2026-12-10", "2026-12-03")).toBe("Segera");
    expect(computeScheduleStatus("2026-12-11", "2026-12-03")).toBe("Terjadwal");

    expect(formatWhatsAppUrl("08")).toBeNull();
    expect(formatWhatsAppUrl("0812-3456-7890")).toBe(
      "https://wa.me/6281234567890"
    );
    expect(generateNextCode(["T001", "T006"], "T", 3)).toBe("T007");
    expect(generateNextCode(["INV-001", "INV-003"], "INV-", 3)).toBe("INV-004");
  });

  it("rejects invalid dates, zero/negative cash amounts, and missing invoice on Pembayaran Tagihan", () => {
    expect(
      cashInSchema.safeParse({
        transaction_date: "",
        source_type: "Pemasukan Lain",
        amount: 50000,
        payment_method: "Tunai",
      }).success
    ).toBe(false);

    expect(
      cashInSchema.safeParse({
        transaction_date: "2026-12-01",
        source_type: "Pembayaran Tagihan",
        order_id: null,
        amount: 50000,
        payment_method: "Tunai",
      }).success
    ).toBe(false);

    expect(
      cashOutSchema.safeParse({
        transaction_date: "2026-12-01",
        category: "Gaji Karyawan",
        item_name: "Gaji Ahmad",
        amount: 0,
        payment_method: "Tunai",
      }).success
    ).toBe(false);

    expect(
      customerSchema.safeParse({
        customer_code: "T007",
        name: "Pak Budi",
        registered_date: "2026-12-03",
      }).success
    ).toBe(true);
  });

  it("round-trips preview database through compressed cookie chunks cleanly", () => {
    const db = getInitialPreviewDb();
    db.orders.push({
      id: "22222222-2222-4222-8222-222222222299",
      invoice_no: "INV-004",
      customer_id: db.customers[0].id,
      service_date: "2026-12-04",
      service_type: "Pembersihan Awal",
      bill_amount: 500000,
      work_status: "Terjadwal",
      next_service_date: null,
      notes: "Order baru test",
    });

    const chunks = encodePreviewDb(db);
    expect(chunks.length).toBeGreaterThan(0);
    expect(chunks.length).toBeLessThanOrEqual(2);

    const decoded = decodePreviewDb(chunks);
    expect(decoded).not.toBeNull();
    expect(decoded?.orders.some((o) => o.invoice_no === "INV-004")).toBe(true);
  });
});
