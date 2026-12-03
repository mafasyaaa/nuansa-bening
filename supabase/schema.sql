-- ============================================================
-- Nuansa Bening | Skema Database PostgreSQL (Supabase)
-- Memisahkan Kas Masuk & Kas Keluar dengan Audit Trail & RLS
-- ============================================================

create extension if not exists "pgcrypto";

-- 1. Pengaturan Bisnis & Saldo Awal
create table if not exists public.app_settings (
  id integer primary key default 1 check (id = 1),
  business_name text not null default 'Nuansa Bening',
  opening_balance bigint not null default 0,
  opening_date date not null default '2026-12-01',
  initial_cleaning_price bigint not null default 500000 check (initial_cleaning_price >= 0),
  periodic_cleaning_price bigint not null default 100000 check (periodic_cleaning_price >= 0),
  maintenance_interval_months integer not null default 3 check (maintenance_interval_months between 1 and 24),
  updated_at timestamptz not null default now()
);

insert into public.app_settings (id)
values (1)
on conflict (id) do nothing;

-- 2. Data Pelanggan
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  customer_code text not null unique,
  name text not null,
  whatsapp text not null default '',
  address text not null default '',
  registered_date date not null default current_date,
  notes text not null default '',
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customers_code on public.customers(customer_code);

-- 3. Order Pekerjaan & Tagihan (Invoice)
create table if not exists public.service_orders (
  id uuid primary key default gen_random_uuid(),
  invoice_no text not null unique,
  customer_id uuid not null references public.customers(id) on delete restrict,
  service_date date not null,
  service_type text not null check (service_type in ('Pembersihan Awal', 'Perawatan Berkala')),
  bill_amount bigint not null check (bill_amount >= 0),
  work_status text not null default 'Terjadwal' check (work_status in ('Terjadwal', 'Dikerjakan', 'Selesai', 'Batal')),
  next_service_date date null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_service_orders_customer on public.service_orders(customer_id);
create index if not exists idx_service_orders_date on public.service_orders(service_date);
create index if not exists idx_service_orders_next_date on public.service_orders(next_service_date);

-- 4. Kas Masuk (TERPISAH dari Kas Keluar)
create table if not exists public.cash_in_transactions (
  id uuid primary key default gen_random_uuid(),
  transaction_date date not null,
  source_type text not null check (source_type in ('Pembayaran Tagihan', 'Pemasukan Lain')),
  order_id uuid null references public.service_orders(id) on delete set null,
  amount bigint not null check (amount > 0),
  payment_method text not null default 'Tunai' check (payment_method in ('Tunai', 'Transfer Bank', 'QRIS')),
  notes text not null default '',
  created_by uuid null references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cash_in_date on public.cash_in_transactions(transaction_date);
create index if not exists idx_cash_in_order on public.cash_in_transactions(order_id);

-- 5. Kas Keluar (TERPISAH dari Kas Masuk, opsional ditautkan ke pekerjaan untuk hitung profit per job)
create table if not exists public.cash_out_transactions (
  id uuid primary key default gen_random_uuid(),
  transaction_date date not null,
  category text not null check (
    category in (
      'Biaya Lapangan / BBM',
      'Fee / Komisi Teknisi',
      'Pembelian Bahan / Obat',
      'Gaji Karyawan',
      'Kasbon Karyawan',
      'Operasional / Lainnya'
    )
  ),
  order_id uuid null references public.service_orders(id) on delete set null,
  item_name text not null,
  qty numeric(10, 2) null check (qty is null or qty > 0),
  unit text not null default '',
  recipient_or_pic text not null default '',
  amount bigint not null check (amount > 0),
  payment_method text not null default 'Tunai' check (payment_method in ('Tunai', 'Transfer Bank', 'QRIS')),
  notes text not null default '',
  created_by uuid null references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cash_out_date on public.cash_out_transactions(transaction_date);
create index if not exists idx_cash_out_order on public.cash_out_transactions(order_id);
create index if not exists idx_cash_out_category on public.cash_out_transactions(category);

-- 6. Audit Log (Jejak Perubahan Keuangan & Data)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_email text not null default '',
  action text not null check (action in ('CREATE', 'UPDATE', 'DELETE', 'SETTINGS')),
  entity text not null,
  entity_id text not null,
  summary text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);

-- Trigger updated_at otomatis
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_app_settings_updated on public.app_settings;
create trigger trg_app_settings_updated before update on public.app_settings
for each row execute function public.set_updated_at();

drop trigger if exists trg_customers_updated on public.customers;
create trigger trg_customers_updated before update on public.customers
for each row execute function public.set_updated_at();

drop trigger if exists trg_service_orders_updated on public.service_orders;
create trigger trg_service_orders_updated before update on public.service_orders
for each row execute function public.set_updated_at();

drop trigger if exists trg_cash_in_updated on public.cash_in_transactions;
create trigger trg_cash_in_updated before update on public.cash_in_transactions
for each row execute function public.set_updated_at();

drop trigger if exists trg_cash_out_updated on public.cash_out_transactions;
create trigger trg_cash_out_updated before update on public.cash_out_transactions
for each row execute function public.set_updated_at();

-- ============================================================
-- Row Level Security (RLS) - Wajib untuk keamanan di Supabase
-- Hanya user yang sudah login (Owner) yang boleh membaca/menulis.
-- Pastikan "Enable Sign Ups" DIMATIKAN di Supabase Auth setelah akun Owner dibuat.
-- ============================================================

alter table public.app_settings enable row level security;
alter table public.customers enable row level security;
alter table public.service_orders enable row level security;
alter table public.cash_in_transactions enable row level security;
alter table public.cash_out_transactions enable row level security;
alter table public.audit_logs enable row level security;

-- Helper policy: ganti auth.role() = 'authenticated' dengan
-- auth.jwt() ->> 'email' = 'email-owner@anda.com' jika ingin lock di level DB juga.

drop policy if exists "Authenticated full access app_settings" on public.app_settings;
create policy "Authenticated full access app_settings"
  on public.app_settings for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated full access customers" on public.customers;
create policy "Authenticated full access customers"
  on public.customers for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated full access service_orders" on public.service_orders;
create policy "Authenticated full access service_orders"
  on public.service_orders for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated full access cash_in" on public.cash_in_transactions;
create policy "Authenticated full access cash_in"
  on public.cash_in_transactions for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated full access cash_out" on public.cash_out_transactions;
create policy "Authenticated full access cash_out"
  on public.cash_out_transactions for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated full access audit_logs" on public.audit_logs;
create policy "Authenticated full access audit_logs"
  on public.audit_logs for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');
