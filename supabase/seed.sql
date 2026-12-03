-- ============================================================
-- Seed Data Awal dari File: Rekap Nuansa Bening Desember Final.xlsx
-- Jalankan opsional di Supabase SQL Editor jika ingin langsung mengisi
-- data contoh dari Excel ke database.
-- ============================================================

-- 1. Pelanggan (T001 - T006)
insert into public.customers (customer_code, name, whatsapp, address, registered_date, notes)
values
  ('T001', 'Jon', '08', 'Laweyan', '2026-12-01', 'Migrasi dari Excel - lengkapi no WA'),
  ('T002', 'Bu Tia', '08', 'Kartini', '2026-12-01', 'Migrasi dari Excel - lengkapi no WA'),
  ('T003', 'Bu Bandi', '08', 'Jl. Priksan, Gg. Panda', '2026-12-01', 'Migrasi dari Excel - lengkapi no WA'),
  ('T004', 'Pak Purwo', '08', 'Jl. Mastrip', '2026-12-02', 'Migrasi dari Excel - belum ada order'),
  ('T005', 'Butik Indra', '08', 'STI', '2026-12-02', 'Migrasi dari Excel - belum ada order'),
  ('T006', 'Indra', '08', 'Kedung Asem', '2026-12-02', 'Migrasi dari Excel - belum ada order')
on conflict (customer_code) do nothing;

-- 2. Order Pekerjaan (INV-001 s/d INV-003)
insert into public.service_orders (invoice_no, customer_id, service_date, service_type, bill_amount, work_status, next_service_date, notes)
select 'INV-001', id, '2026-12-01', 'Perawatan Berkala', 100000, 'Selesai', '2027-03-01', 'Migrasi Excel'
from public.customers where customer_code = 'T001'
on conflict (invoice_no) do nothing;

insert into public.service_orders (invoice_no, customer_id, service_date, service_type, bill_amount, work_status, next_service_date, notes)
select 'INV-002', id, '2026-12-01', 'Perawatan Berkala', 100000, 'Selesai', '2027-03-01', 'Migrasi Excel'
from public.customers where customer_code = 'T002'
on conflict (invoice_no) do nothing;

insert into public.service_orders (invoice_no, customer_id, service_date, service_type, bill_amount, work_status, next_service_date, notes)
select 'INV-003', id, '2026-12-01', 'Pembersihan Awal', 500000, 'Selesai', '2027-03-01', 'Migrasi Excel'
from public.customers where customer_code = 'T003'
on conflict (invoice_no) do nothing;

-- 3. Kas Masuk (Terpisah - Total Rp700.000)
insert into public.cash_in_transactions (transaction_date, source_type, order_id, amount, payment_method, notes)
select '2026-12-01', 'Pembayaran Tagihan', id, 100000, 'Tunai', 'Pelunasan INV-001 (Jon)'
from public.service_orders where invoice_no = 'INV-001'
  and not exists (select 1 from public.cash_in_transactions where order_id = public.service_orders.id);

insert into public.cash_in_transactions (transaction_date, source_type, order_id, amount, payment_method, notes)
select '2026-12-01', 'Pembayaran Tagihan', id, 100000, 'Tunai', 'Pelunasan INV-002 (Bu Tia)'
from public.service_orders where invoice_no = 'INV-002'
  and not exists (select 1 from public.cash_in_transactions where order_id = public.service_orders.id);

insert into public.cash_in_transactions (transaction_date, source_type, order_id, amount, payment_method, notes)
select '2026-12-01', 'Pembayaran Tagihan', id, 500000, 'Tunai', 'Pelunasan INV-003 (Bu Bandi)'
from public.service_orders where invoice_no = 'INV-003'
  and not exists (select 1 from public.cash_in_transactions where order_id = public.service_orders.id);

-- 4. Kas Keluar (Terpisah - Total Rp450.000: Rp205.000 biaya job + Rp245.000 operasional/stok/gaji/kasbon)
-- Catatan: Di Excel baris 9-15 belum bertanggal; di sini diberi tanggal 2026-12-01 agar Saldo Harian sinkron (Rp250.000).
insert into public.cash_out_transactions (transaction_date, category, order_id, item_name, qty, unit, recipient_or_pic, amount, payment_method, notes)
select '2026-12-01', 'Biaya Lapangan / BBM', id, 'BBM', null, '', '', 45000, 'Tunai', 'Biaya lapangan INV-001'
from public.service_orders where invoice_no = 'INV-001'
  and not exists (select 1 from public.cash_out_transactions where item_name = 'BBM' and amount = 45000);

insert into public.cash_out_transactions (transaction_date, category, order_id, item_name, qty, unit, recipient_or_pic, amount, payment_method, notes)
select '2026-12-01', 'Fee / Komisi Teknisi', id, 'Fee Om Salam', null, '', 'Om Salam', 10000, 'Tunai', 'Fee pekerjaan INV-002'
from public.service_orders where invoice_no = 'INV-002'
  and not exists (select 1 from public.cash_out_transactions where item_name = 'Fee Om Salam' and amount = 10000);

insert into public.cash_out_transactions (transaction_date, category, order_id, item_name, qty, unit, recipient_or_pic, amount, payment_method, notes)
select '2026-12-01', 'Biaya Lapangan / BBM', id, 'Dapur', null, '', '', 150000, 'Tunai', 'Keperluan lapangan INV-003'
from public.service_orders where invoice_no = 'INV-003'
  and not exists (select 1 from public.cash_out_transactions where item_name = 'Dapur' and amount = 150000);

insert into public.cash_out_transactions (transaction_date, category, order_id, item_name, qty, unit, recipient_or_pic, amount, payment_method, notes)
select '2026-12-01', 'Operasional / Lainnya', null, 'Kas', null, '', '', 50000, 'Tunai', 'Migrasi Excel (sebelumnya tanpa tanggal)'
where not exists (select 1 from public.cash_out_transactions where item_name = 'Kas' and amount = 50000);

insert into public.cash_out_transactions (transaction_date, category, order_id, item_name, qty, unit, recipient_or_pic, amount, payment_method, notes)
select '2026-12-01', 'Operasional / Lainnya', null, 'Rekreasi', null, '', '', 10000, 'Tunai', 'Migrasi Excel (sebelumnya tanpa tanggal)'
where not exists (select 1 from public.cash_out_transactions where item_name = 'Rekreasi' and amount = 10000);

insert into public.cash_out_transactions (transaction_date, category, order_id, item_name, qty, unit, recipient_or_pic, amount, payment_method, notes)
select '2026-12-01', 'Gaji Karyawan', null, 'Gaji Ahmad', null, '', 'Ahmad', 30000, 'Tunai', 'Migrasi Excel (sebelumnya tanpa tanggal)'
where not exists (select 1 from public.cash_out_transactions where item_name = 'Gaji Ahmad' and amount = 30000);

insert into public.cash_out_transactions (transaction_date, category, order_id, item_name, qty, unit, recipient_or_pic, amount, payment_method, notes)
select '2026-12-01', 'Pembelian Bahan / Obat', null, 'Obat Biru', 2, 'pcs', '', 40000, 'Tunai', 'Migrasi Excel (2pcs Obat Biru)'
where not exists (select 1 from public.cash_out_transactions where item_name = 'Obat Biru' and amount = 40000);

insert into public.cash_out_transactions (transaction_date, category, order_id, item_name, qty, unit, recipient_or_pic, amount, payment_method, notes)
select '2026-12-01', 'Pembelian Bahan / Obat', null, 'Obat Kuning', 2, 'pcs', '', 26000, 'Tunai', 'Migrasi Excel (2pcs Obat Kuning)'
where not exists (select 1 from public.cash_out_transactions where item_name = 'Obat Kuning' and amount = 26000);

insert into public.cash_out_transactions (transaction_date, category, order_id, item_name, qty, unit, recipient_or_pic, amount, payment_method, notes)
select '2026-12-01', 'Pembelian Bahan / Obat', null, 'Obat Bening', 1, 'pcs', '', 43000, 'Tunai', 'Migrasi Excel (1pcs Obat Bening)'
where not exists (select 1 from public.cash_out_transactions where item_name = 'Obat Bening' and amount = 43000);

insert into public.cash_out_transactions (transaction_date, category, order_id, item_name, qty, unit, recipient_or_pic, amount, payment_method, notes)
select '2026-12-01', 'Kasbon Karyawan', null, 'Kasbon Erik', null, '', 'Erik', 46000, 'Tunai', 'Migrasi Excel (sebelumnya tanpa tanggal)'
where not exists (select 1 from public.cash_out_transactions where item_name = 'Kasbon Erik' and amount = 46000);
