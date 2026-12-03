export const SERVICE_TYPES = ["Pembersihan Awal", "Perawatan Berkala"] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

export const WORK_STATUSES = [
  "Terjadwal",
  "Dikerjakan",
  "Selesai",
  "Batal",
] as const;
export type WorkStatus = (typeof WORK_STATUSES)[number];

export const PAYMENT_STATUSES = [
  "Belum Dibayar",
  "Sebagian",
  "Lunas",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const CASH_IN_SOURCES = [
  "Pembayaran Tagihan",
  "Pemasukan Lain",
] as const;
export type CashInSource = (typeof CASH_IN_SOURCES)[number];

export const CASH_OUT_CATEGORIES = [
  "Biaya Lapangan / BBM",
  "Fee / Komisi Teknisi",
  "Pembelian Bahan / Obat",
  "Gaji Karyawan",
  "Kasbon Karyawan",
  "Operasional / Lainnya",
] as const;
export type CashOutCategory = (typeof CASH_OUT_CATEGORIES)[number];

export const PAYMENT_METHODS = ["Tunai", "Transfer Bank", "QRIS"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export type ScheduleStatus =
  | "Belum ada jadwal"
  | "Lewat jadwal"
  | "Segera"
  | "Terjadwal";

export interface AppSettings {
  id: number;
  business_name: string;
  opening_balance: number;
  opening_date: string;
  initial_cleaning_price: number;
  periodic_cleaning_price: number;
  maintenance_interval_months: number;
  updated_at?: string;
}

export interface Customer {
  id: string;
  customer_code: string;
  name: string;
  whatsapp: string;
  address: string;
  registered_date: string;
  notes: string;
  is_archived: boolean;
  created_at?: string;
}

export interface ServiceOrder {
  id: string;
  invoice_no: string;
  customer_id: string;
  service_date: string;
  service_type: ServiceType;
  bill_amount: number;
  work_status: WorkStatus;
  next_service_date: string | null;
  notes: string;
  created_at?: string;
}

export interface CashInTransaction {
  id: string;
  transaction_date: string;
  source_type: CashInSource;
  order_id: string | null;
  amount: number;
  payment_method: PaymentMethod;
  notes: string;
  created_at?: string;
}

export interface CashOutTransaction {
  id: string;
  transaction_date: string;
  category: CashOutCategory;
  order_id: string | null;
  item_name: string;
  qty: number | null;
  unit: string;
  recipient_or_pic: string;
  amount: number;
  payment_method: PaymentMethod;
  notes: string;
  created_at?: string;
}

export interface AuditLog {
  id: string;
  actor_email: string;
  action: "CREATE" | "UPDATE" | "DELETE" | "SETTINGS";
  entity: string;
  entity_id: string;
  summary: string;
  created_at: string;
}

export interface OrderSummary extends ServiceOrder {
  customer?: Customer;
  paidAmount: number;
  remainingAmount: number;
  paymentStatus: PaymentStatus;
  directCost: number;
  netProfit: number;
}

export interface CustomerScheduleSummary extends Customer {
  lastServiceDate: string | null;
  nextServiceDate: string | null;
  scheduleStatus: ScheduleStatus;
  totalOrders: number;
  totalPaid: number;
}

export interface DailyLedgerRow {
  date: string;
  openingBalance: number;
  cashIn: number;
  cashOut: number;
  netCashFlow: number;
  closingBalance: number;
  cashInItems: CashInTransaction[];
  cashOutItems: CashOutTransaction[];
}
