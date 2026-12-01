-- =====================================================================
-- SKEMA DATABASE SUPABASE — KAS AWAK (KEUANGAN RUMAH TANGGA ADHI-ATIKAH)
-- Jalankan seluruh script ini di: Supabase Dashboard -> SQL Editor -> Run
-- =====================================================================

-- 1. Tabel Profil User & Role (Admin, Anak, Operasional)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  role text not null default 'admin' check (role in ('admin', 'anak', 'operasional')),
  allowed_wallets text[] default '{}',
  created_at timestamptz default now()
);

-- 2. Tabel Dompet / Rekening
create table if not exists public.wallets (
  id text primary key,
  name text not null unique,
  owner text not null default 'Bersama', -- Bersama, Adhi, Atikah, Arkana
  type text not null default 'bank',     -- bank, cash, ewallet
  initial_balance numeric not null default 0,
  color text default '#1565c0',
  is_active boolean default true,
  created_at timestamptz default now()
);

-- 3. Tabel Transaksi Utama (Flat Table menggantikan tabel bulanan bertumpuk)
create table if not exists public.transactions (
  id text primary key,
  date date not null,
  title text not null,
  type text not null check (type in ('income', 'expense', 'transfer')),
  category text not null default 'Lainnya',
  wallet_name text not null,
  to_wallet_name text, -- Diisi khusus jika type = 'transfer'
  amount numeric not null check (amount >= 0),
  notes text default '',
  recorded_by text not null default 'Adhi',
  created_at timestamptz default now()
);

-- 4. Tabel Investasi, Proyek & Aset (Emas, Saham, Proyek Perumahan)
create table if not exists public.investments (
  id text primary key,
  name text not null,
  asset_type text not null default 'Proyek', -- Proyek, Emas, Saham, Properti
  start_date date not null,
  due_date date,
  principal_amount numeric not null default 0,
  remaining_principal numeric not null default 0,
  expected_return_pct numeric default 0,
  realized_profit numeric default 0,
  unit_info text default '', -- Misal: 'LM 10 Gram'
  status text not null default 'Berjalan' check (status in ('Berjalan', 'Lunas', 'Aktif')),
  notes text default '',
  created_at timestamptz default now()
);

-- 5. Tabel Kegiatan / Event & Reimburse (Kompek UI, Olimpiade UPI, dll)
create table if not exists public.event_expenses (
  id text primary key,
  event_name text not null,
  date date not null,
  title text not null,
  amount numeric not null default 0,
  split_count integer not null default 1,
  funding_source text not null default 'Talangan', -- Sekolah, Talangan, CK 4 Orang
  status text not null default 'Belum Reimburse' check (status in ('Belum Reimburse', 'Lunas')),
  notes text default '',
  created_at timestamptz default now()
);

-- 6. Tabel Keep-Alive (Mencegah Supabase Free Tier Auto-Pause)
create table if not exists public.keep_alive_logs (
  id bigint generated always as identity primary key,
  source text default 'manual',
  pinged_at timestamptz default now()
);

-- =====================================================================
-- DATA AWAL DOMPET RUMAH TANGGA AWAK
-- =====================================================================
insert into public.wallets (id, name, owner, type, initial_balance, color) values
  ('w-bsi-awak', 'BSI AWAK', 'Bersama', 'bank', 12719505, '#00897b'),
  ('w-bsb', 'BSB', 'Bersama', 'bank', 362021, '#1565c0'),
  ('w-seabank', 'SeaBank', 'Bersama', 'bank', 28029417, '#ef6c00'),
  ('w-tunai', 'Tunai', 'Bersama', 'cash', 3600000, '#2e7d32'),
  ('w-bsi-arkana', 'BSI Arkana', 'Arkana', 'bank', 15000000, '#6a1b9a'),
  ('w-ovo', 'OVO', 'Bersama', 'ewallet', 500000, '#4a148c'),
  ('w-shopeepay', 'ShopeePay', 'Bersama', 'ewallet', 350000, '#d84315'),
  ('w-mandiri', 'Mandiri Adhi', 'Adhi', 'bank', 0, '#0d47a1'),
  ('w-bank9', 'Bank 9 Jambi', 'Adhi', 'bank', 0, '#00695c')
on conflict (id) do nothing;

-- =====================================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.wallets enable row level security;
alter table public.transactions enable row level security;
alter table public.investments enable row level security;
alter table public.event_expenses enable row level security;
alter table public.keep_alive_logs enable row level security;

-- Policy untuk user yang sudah login (Adhi & Atikah)
create policy "Authenticated read profiles" on public.profiles for select to authenticated using (true);
create policy "Authenticated manage wallets" on public.wallets for all to authenticated using (true) with check (true);
create policy "Authenticated manage transactions" on public.transactions for all to authenticated using (true) with check (true);
create policy "Authenticated manage investments" on public.investments for all to authenticated using (true) with check (true);
create policy "Authenticated manage events" on public.event_expenses for all to authenticated using (true) with check (true);

-- Policy khusus keep_alive agar Vercel Cron bisa ping tanpa login
create policy "Allow public ping insert" on public.keep_alive_logs for insert to anon, authenticated with check (true);
create policy "Allow public ping select" on public.keep_alive_logs for select to anon, authenticated using (true);
