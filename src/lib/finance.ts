import type {
  CashInTransaction,
  CashOutCategory,
  CashOutTransaction,
  Customer,
  CustomerScheduleSummary,
  DailyLedgerRow,
  OrderSummary,
  PaymentStatus,
  ScheduleStatus,
  ServiceOrder,
  WorkStatus,
} from "./types";
import { CASH_OUT_CATEGORIES } from "./types";

/**
 * Menambahkan bulan ke tanggal YYYY-MM-DD dengan perilaku seperti Excel EDATE
 * (jika tanggal melebihi jumlah hari di bulan tujuan, otomatis clamp ke akhir bulan).
 */
export function addMonthsISODate(isoDate: string, months: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;

  const targetMonthIndex = m - 1 + months;
  const targetYear = y + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;

  const lastDayOfTargetMonth = new Date(
    Date.UTC(targetYear, normalizedMonth + 1, 0)
  ).getUTCDate();
  const clampedDay = Math.min(d, lastDayOfTargetMonth);

  const mm = String(normalizedMonth + 1).padStart(2, "0");
  const dd = String(clampedDay).padStart(2, "0");
  return `${targetYear}-${mm}-${dd}`;
}

export function addDaysISODate(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/**
 * Jadwal perawatan berikutnya hanya aktif jika status pekerjaan = 'Selesai'.
 */
export function computeNextServiceDate(
  serviceDate: string,
  workStatus: WorkStatus,
  intervalMonths = 3
): string | null {
  if (workStatus !== "Selesai" || !serviceDate) return null;
  return addMonthsISODate(serviceDate, intervalMonths);
}

export function computePaymentStatus(
  billAmount: number,
  paidAmount: number
): PaymentStatus {
  const remaining = Math.max(billAmount - paidAmount, 0);
  if (remaining <= 0) return "Lunas";
  if (paidAmount <= 0) return "Belum Dibayar";
  return "Sebagian";
}

export function enrichOrders(
  orders: ServiceOrder[],
  customers: Customer[],
  cashIn: CashInTransaction[],
  cashOut: CashOutTransaction[]
): OrderSummary[] {
  const customerMap = new Map(customers.map((c) => [c.id, c]));

  const paidByOrder = new Map<string, number>();
  for (const tx of cashIn) {
    if (tx.order_id) {
      paidByOrder.set(
        tx.order_id,
        (paidByOrder.get(tx.order_id) ?? 0) + Number(tx.amount)
      );
    }
  }

  const costByOrder = new Map<string, number>();
  for (const tx of cashOut) {
    if (tx.order_id) {
      costByOrder.set(
        tx.order_id,
        (costByOrder.get(tx.order_id) ?? 0) + Number(tx.amount)
      );
    }
  }

  return orders.map((order) => {
    const paidAmount = paidByOrder.get(order.id) ?? 0;
    const remainingAmount = Math.max(Number(order.bill_amount) - paidAmount, 0);
    const directCost = costByOrder.get(order.id) ?? 0;
    return {
      ...order,
      bill_amount: Number(order.bill_amount),
      customer: customerMap.get(order.customer_id),
      paidAmount,
      remainingAmount,
      paymentStatus: computePaymentStatus(Number(order.bill_amount), paidAmount),
      directCost,
      netProfit: paidAmount - directCost,
    };
  });
}

export function computeScheduleStatus(
  nextServiceDate: string | null,
  todayISO: string
): ScheduleStatus {
  if (!nextServiceDate) return "Belum ada jadwal";
  if (nextServiceDate < todayISO) return "Lewat jadwal";
  const sevenDaysLater = addDaysISODate(todayISO, 7);
  if (nextServiceDate <= sevenDaysLater) return "Segera";
  return "Terjadwal";
}

export function enrichCustomers(
  customers: Customer[],
  orderSummaries: OrderSummary[],
  todayISO: string
): CustomerScheduleSummary[] {
  return customers.map((customer) => {
    const customerOrders = orderSummaries.filter(
      (o) => o.customer_id === customer.id
    );
    const completedWithNext = customerOrders
      .filter((o) => o.work_status === "Selesai" && o.next_service_date)
      .sort((a, b) =>
        (b.next_service_date ?? "").localeCompare(a.next_service_date ?? "")
      );

    const latestNext = completedWithNext[0]?.next_service_date ?? null;
    const latestCompletedDate =
      customerOrders
        .filter((o) => o.work_status === "Selesai")
        .sort((a, b) => b.service_date.localeCompare(a.service_date))[0]
        ?.service_date ?? null;

    const totalPaid = customerOrders.reduce((sum, o) => sum + o.paidAmount, 0);

    return {
      ...customer,
      lastServiceDate: latestCompletedDate,
      nextServiceDate: latestNext,
      scheduleStatus: computeScheduleStatus(latestNext, todayISO),
      totalOrders: customerOrders.length,
      totalPaid,
    };
  });
}

/**
 * Menghitung Buku Kas Harian (Saldo Awal, Kas Masuk, Kas Keluar, Profit/Selisih, Saldo Akhir)
 * secara deterministik sehingga saldo selalu sinkron 100% dengan Saldo Kas Berjalan.
 */
export function computeDailyLedger(
  openingBalance: number,
  cashIn: CashInTransaction[],
  cashOut: CashOutTransaction[]
): {
  rows: DailyLedgerRow[];
  totalCashIn: number;
  totalCashOut: number;
  currentBalance: number;
} {
  const byDate = new Map<
    string,
    { inItems: CashInTransaction[]; outItems: CashOutTransaction[] }
  >();

  for (const item of cashIn) {
    const entry = byDate.get(item.transaction_date) ?? {
      inItems: [],
      outItems: [],
    };
    entry.inItems.push(item);
    byDate.set(item.transaction_date, entry);
  }

  for (const item of cashOut) {
    const entry = byDate.get(item.transaction_date) ?? {
      inItems: [],
      outItems: [],
    };
    entry.outItems.push(item);
    byDate.set(item.transaction_date, entry);
  }

  const sortedDates = Array.from(byDate.keys()).sort((a, b) =>
    a.localeCompare(b)
  );

  let runningBalance = Number(openingBalance);
  let totalCashIn = 0;
  let totalCashOut = 0;

  const rows: DailyLedgerRow[] = sortedDates.map((date) => {
    const group = byDate.get(date)!;
    const dayIn = group.inItems.reduce((s, x) => s + Number(x.amount), 0);
    const dayOut = group.outItems.reduce((s, x) => s + Number(x.amount), 0);
    const dayOpening = runningBalance;
    const dayClosing = dayOpening + dayIn - dayOut;

    runningBalance = dayClosing;
    totalCashIn += dayIn;
    totalCashOut += dayOut;

    return {
      date,
      openingBalance: dayOpening,
      cashIn: dayIn,
      cashOut: dayOut,
      netCashFlow: dayIn - dayOut,
      closingBalance: dayClosing,
      cashInItems: group.inItems,
      cashOutItems: group.outItems,
    };
  });

  return {
    rows,
    totalCashIn,
    totalCashOut,
    currentBalance: runningBalance,
  };
}

export function computeMonthlyProfitSummary(
  monthYYYYMM: string,
  cashIn: CashInTransaction[],
  cashOut: CashOutTransaction[]
) {
  const monthIn = cashIn.filter((tx) =>
    tx.transaction_date.startsWith(monthYYYYMM)
  );
  const monthOut = cashOut.filter((tx) =>
    tx.transaction_date.startsWith(monthYYYYMM)
  );

  const totalCashIn = monthIn.reduce((s, tx) => s + Number(tx.amount), 0);
  const totalCashOut = monthOut.reduce((s, tx) => s + Number(tx.amount), 0);
  const netProfit = totalCashIn - totalCashOut;

  const jobRevenueIn = monthIn
    .filter((tx) => tx.source_type === "Pembayaran Tagihan")
    .reduce((s, tx) => s + Number(tx.amount), 0);
  const otherCashIn = totalCashIn - jobRevenueIn;

  const directJobCost = monthOut
    .filter((tx) => Boolean(tx.order_id))
    .reduce((s, tx) => s + Number(tx.amount), 0);
  const operatingCost = totalCashOut - directJobCost;

  const categoryTotals: Record<CashOutCategory, number> = {
    "Biaya Lapangan / BBM": 0,
    "Fee / Komisi Teknisi": 0,
    "Pembelian Bahan / Obat": 0,
    "Gaji Karyawan": 0,
    "Kasbon Karyawan": 0,
    "Operasional / Lainnya": 0,
  };

  for (const cat of CASH_OUT_CATEGORIES) {
    categoryTotals[cat] = monthOut
      .filter((tx) => tx.category === cat)
      .reduce((s, tx) => s + Number(tx.amount), 0);
  }

  return {
    totalCashIn,
    totalCashOut,
    netProfit,
    jobRevenueIn,
    otherCashIn,
    directJobCost,
    operatingCost,
    grossJobProfit: jobRevenueIn - directJobCost,
    categoryTotals,
  };
}

export function generateNextCode(
  existingCodes: string[],
  prefix: string,
  padLength = 3
): string {
  let maxNum = 0;
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`^${escaped}(\\d+)$`, "i");

  for (const code of existingCodes) {
    const match = code.trim().match(regex);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(padLength, "0")}`;
}

export function formatRupiah(amount: number): string {
  const num = Number(amount) || 0;
  const prefix = num < 0 ? "-Rp " : "Rp ";
  return `${prefix}${Math.abs(num).toLocaleString("id-ID")}`;
}

export function formatDateID(isoDate: string | null | undefined): string {
  if (!isoDate) return "-";
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  return `${String(d).padStart(2, "0")} ${months[m - 1]} ${y}`;
}

export function formatWhatsAppUrl(
  rawPhone: string,
  message?: string
): string | null {
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length < 9) return null;
  let normalized = digits;
  if (normalized.startsWith("0")) {
    normalized = `62${normalized.slice(1)}`;
  } else if (!normalized.startsWith("62")) {
    normalized = `62${normalized}`;
  }
  const base = `https://wa.me/${normalized}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function getTodayJakartaISO(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
