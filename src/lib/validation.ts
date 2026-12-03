import { z } from "zod";
import {
  CASH_IN_SOURCES,
  CASH_OUT_CATEGORIES,
  PAYMENT_METHODS,
  SERVICE_TYPES,
  WORK_STATUSES,
} from "./types";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const customerSchema = z.object({
  customer_code: z
    .string()
    .trim()
    .min(2, "ID Pelanggan minimal 2 karakter")
    .max(20, "ID Pelanggan maksimal 20 karakter"),
  name: z
    .string()
    .trim()
    .min(2, "Nama pelanggan wajib diisi")
    .max(120, "Nama terlalu panjang"),
  whatsapp: z
    .string()
    .trim()
    .max(30, "Nomor WhatsApp terlalu panjang")
    .default(""),
  address: z.string().trim().max(250, "Alamat terlalu panjang").default(""),
  registered_date: z
    .string()
    .regex(isoDateRegex, "Tanggal daftar tidak valid (YYYY-MM-DD)"),
  notes: z.string().trim().max(500).default(""),
});

export const serviceOrderSchema = z.object({
  invoice_no: z
    .string()
    .trim()
    .min(3, "No. Tagihan wajib diisi")
    .max(30, "No. Tagihan terlalu panjang"),
  customer_id: z.string().uuid("Pelanggan wajib dipilih"),
  service_date: z
    .string()
    .regex(isoDateRegex, "Tanggal pekerjaan wajib diisi (YYYY-MM-DD)"),
  service_type: z.enum(SERVICE_TYPES),
  bill_amount: z.coerce
    .number()
    .int("Nilai tagihan harus bilangan bulat")
    .min(0, "Nilai tagihan tidak boleh negatif"),
  work_status: z.enum(WORK_STATUSES),
  notes: z.string().trim().max(500).default(""),
});

export const cashInSchema = z
  .object({
    transaction_date: z
      .string()
      .regex(isoDateRegex, "Tanggal kas masuk wajib diisi"),
    source_type: z.enum(CASH_IN_SOURCES),
    order_id: z.string().uuid().nullable().optional(),
    amount: z.coerce
      .number()
      .int("Nominal harus bilangan bulat")
      .positive("Nominal kas masuk harus lebih dari 0"),
    payment_method: z.enum(PAYMENT_METHODS),
    notes: z.string().trim().max(500).default(""),
  })
  .superRefine((val, ctx) => {
    if (val.source_type === "Pembayaran Tagihan" && !val.order_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["order_id"],
        message: "Pilih tagihan/invoice untuk Pembayaran Tagihan",
      });
    }
  });

export const cashOutSchema = z.object({
  transaction_date: z
    .string()
    .regex(isoDateRegex, "Tanggal kas keluar wajib diisi"),
  category: z.enum(CASH_OUT_CATEGORIES),
  order_id: z.string().uuid().nullable().optional(),
  item_name: z
    .string()
    .trim()
    .min(2, "Nama pengeluaran/item wajib diisi")
    .max(150),
  qty: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z.number().positive("Qty harus > 0").nullable()
  ),
  unit: z.string().trim().max(30).default(""),
  recipient_or_pic: z.string().trim().max(100).default(""),
  amount: z.coerce
    .number()
    .int("Nominal harus bilangan bulat")
    .positive("Nominal kas keluar harus lebih dari 0"),
  payment_method: z.enum(PAYMENT_METHODS),
  notes: z.string().trim().max(500).default(""),
});

export const appSettingsSchema = z.object({
  business_name: z.string().trim().min(2).max(100),
  opening_balance: z.coerce.number().int(),
  opening_date: z.string().regex(isoDateRegex, "Tanggal saldo awal tidak valid"),
  initial_cleaning_price: z.coerce.number().int().min(0),
  periodic_cleaning_price: z.coerce.number().int().min(0),
  maintenance_interval_months: z.coerce.number().int().min(1).max(24),
});
