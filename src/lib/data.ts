import { redirect } from "next/navigation";
import {
  computeDailyLedger,
  enrichCustomers,
  enrichOrders,
  getTodayJakartaISO,
} from "./finance";
import { isLocalPreviewEnabled, readPreviewDb } from "./preview-store";
import {
  createClient,
  isAllowedOwnerEmail,
  isSupabaseConfigured,
} from "./supabase/server";
import type {
  AppSettings,
  AuditLog,
  CashInTransaction,
  CashOutTransaction,
  Customer,
  ServiceOrder,
} from "./types";

export const DEFAULT_SETTINGS: AppSettings = {
  id: 1,
  business_name: "Nuansa Bening",
  opening_balance: 0,
  opening_date: "2026-12-01",
  initial_cleaning_price: 500000,
  periodic_cleaning_price: 100000,
  maintenance_interval_months: 3,
};

export async function requireOwnerSession() {
  if (!isSupabaseConfigured()) {
    redirect("/setup");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAllowedOwnerEmail(user.email)) {
    redirect("/login");
  }

  return { supabase, user };
}

export async function getWorkspaceData() {
  const todayISO = getTodayJakartaISO();

  if (isLocalPreviewEnabled()) {
    const db = await readPreviewDb();
    const activeCustomers = db.customers.filter((c) => !c.is_archived);
    const sortedOrders = [...db.orders].sort((a, b) =>
      b.service_date.localeCompare(a.service_date) ||
      b.invoice_no.localeCompare(a.invoice_no)
    );
    const sortedCashIn = [...db.cashIn].sort((a, b) =>
      b.transaction_date.localeCompare(a.transaction_date)
    );
    const sortedCashOut = [...db.cashOut].sort((a, b) =>
      b.transaction_date.localeCompare(a.transaction_date)
    );
    const orderSummaries = enrichOrders(
      sortedOrders,
      activeCustomers,
      sortedCashIn,
      sortedCashOut
    );
    const customerSummaries = enrichCustomers(
      activeCustomers,
      orderSummaries,
      todayISO
    );
    const ledger = computeDailyLedger(
      Number(db.settings.opening_balance),
      sortedCashIn,
      sortedCashOut
    );

    return {
      isPreviewMode: true,
      userEmail: "owner-preview@nuansabening.local",
      todayISO,
      settings: db.settings,
      customers: customerSummaries,
      orders: orderSummaries,
      cashIn: sortedCashIn,
      cashOut: sortedCashOut,
      ledger,
      auditLogs: db.auditLogs.slice(0, 40),
    };
  }

  const { supabase, user } = await requireOwnerSession();

  const [
    settingsRes,
    customersRes,
    ordersRes,
    cashInRes,
    cashOutRes,
    auditRes,
  ] = await Promise.all([
    supabase.from("app_settings").select("*").eq("id", 1).maybeSingle(),
    supabase
      .from("customers")
      .select("*")
      .eq("is_archived", false)
      .order("customer_code", { ascending: true }),
    supabase
      .from("service_orders")
      .select("*")
      .order("service_date", { ascending: false })
      .order("invoice_no", { ascending: false }),
    supabase
      .from("cash_in_transactions")
      .select("*")
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("cash_out_transactions")
      .select("*")
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(40),
  ]);

  const settings: AppSettings = settingsRes.data ?? DEFAULT_SETTINGS;
  const customers: Customer[] = (customersRes.data ?? []) as Customer[];
  const orders: ServiceOrder[] = (ordersRes.data ?? []) as ServiceOrder[];
  const cashIn: CashInTransaction[] = (cashInRes.data ?? []) as CashInTransaction[];
  const cashOut: CashOutTransaction[] = (cashOutRes.data ?? []) as CashOutTransaction[];
  const auditLogs: AuditLog[] = (auditRes.data ?? []) as AuditLog[];

  const orderSummaries = enrichOrders(orders, customers, cashIn, cashOut);
  const customerSummaries = enrichCustomers(customers, orderSummaries, todayISO);
  const ledger = computeDailyLedger(
    Number(settings.opening_balance),
    cashIn,
    cashOut
  );

  return {
    isPreviewMode: false,
    userEmail: user.email ?? "Owner",
    todayISO,
    settings,
    customers: customerSummaries,
    orders: orderSummaries,
    cashIn,
    cashOut,
    ledger,
    auditLogs,
  };
}
