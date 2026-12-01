export const DEFAULT_WALLETS = [
  { id: 'w-bsi-awak', name: 'BSI AWAK', owner: 'Bersama', type: 'bank', initial_balance: 12719505, color: '#0f766e' },
  { id: 'w-bsb', name: 'BSB', owner: 'Bersama', type: 'bank', initial_balance: 362021, color: '#1d4ed8' },
  { id: 'w-seabank', name: 'SeaBank', owner: 'Bersama', type: 'bank', initial_balance: 28029417, color: '#ea580c' },
  { id: 'w-tunai', name: 'Tunai', owner: 'Bersama', type: 'cash', initial_balance: 3600000, color: '#15803d' },
  { id: 'w-bsi-arkana', name: 'BSI Arkana', owner: 'Arkana', type: 'bank', initial_balance: 15000000, color: '#7e22ce' },
  { id: 'w-ovo', name: 'OVO', owner: 'Bersama', type: 'ewallet', initial_balance: 500000, color: '#581c87' },
  { id: 'w-shopeepay', name: 'ShopeePay', owner: 'Bersama', type: 'ewallet', initial_balance: 350000, color: '#c2410c' },
];

export const DEFAULT_USERS = [
  { id: 'u-adhi', name: 'Adhi Kurniawan', email: 'adhi@adhikurniawan.my.id', role: 'admin', avatar: 'A', allowedWallets: ['ALL'] },
  { id: 'u-atikah', name: 'Atikah', email: 'atikah@adhikurniawan.my.id', role: 'admin', avatar: 'T', allowedWallets: ['ALL'] },
  { id: 'u-arkana', name: 'Arkana (Contoh Role Anak)', email: 'arkana@adhikurniawan.my.id', role: 'anak', avatar: 'K', allowedWallets: ['BSI Arkana'] },
];

export const SEED_TRANSACTIONS = [
  { id: 'seed-1', date: '2026-11-05', title: 'Gaji ASN', type: 'income', category: 'Gaji & Tunjangan', wallet_name: 'BSB', to_wallet_name: null, amount: 3924100, notes: 'Gaji rutin bulanan', recorded_by: 'Atikah' },
  { id: 'seed-2', date: '2026-11-08', title: 'Susu & Popok Arkana', type: 'expense', category: 'Kebutuhan Arkana', wallet_name: 'BSI AWAK', to_wallet_name: null, amount: 450000, notes: 'Stok bulanan', recorded_by: 'Atikah' },
  { id: 'seed-3', date: '2026-11-10', title: 'Top Up OVO Grab', type: 'transfer', category: 'Mutasi Dompet', wallet_name: 'BSI AWAK', to_wallet_name: 'OVO', amount: 300000, notes: 'Saldo transportasi', recorded_by: 'Adhi' },
  { id: 'seed-4', date: '2026-11-12', title: 'Makan Kopi Loer', type: 'expense', category: 'Makan & Jajan', wallet_name: 'SeaBank', to_wallet_name: null, amount: 285000, notes: 'Makan malam keluarga', recorded_by: 'Adhi' },
  { id: 'seed-5', date: '2026-11-15', title: 'Belanja Pasar & Dapur', type: 'expense', category: 'Makan & Jajan', wallet_name: 'Tunai', to_wallet_name: null, amount: 650000, notes: '', recorded_by: 'Atikah' },
  { id: 'seed-6', date: '2026-10-13', title: 'Insentif & TPG', type: 'income', category: 'Gaji & Tunjangan', wallet_name: 'BSB', to_wallet_name: null, amount: 6278360, notes: '', recorded_by: 'Atikah' },
  { id: 'seed-7', date: '2026-10-20', title: 'Olah Raga Padel', type: 'expense', category: 'Olahraga & Hiburan', wallet_name: 'BSI AWAK', to_wallet_name: null, amount: 224500, notes: '', recorded_by: 'Adhi' },
  { id: 'seed-8', date: '2026-05-10', title: 'Bayar Kontrakan Tahunan', type: 'expense', category: 'Hunian & Utilitas', wallet_name: 'BSI AWAK', to_wallet_name: null, amount: 13000000, notes: 'Kontrakan 1 tahun', recorded_by: 'Adhi' },
  { id: 'seed-9', date: '2026-03-18', title: 'Laba Investasi Dumai', type: 'income', category: 'Laba Investasi/Proyek', wallet_name: 'BSI AWAK', to_wallet_name: null, amount: 26000000, notes: 'Bagi hasil proyek', recorded_by: 'Adhi' },
  { id: 'seed-10', date: '2026-03-20', title: 'Zakat & THR Keluar', type: 'expense', category: 'Keluarga & Sosial', wallet_name: 'BSI AWAK', to_wallet_name: null, amount: 3090000, notes: 'Ramadhan 2026', recorded_by: 'Atikah' },
];

export const SEED_INVESTMENTS = [
  { id: 'inv-1', name: 'Bagi Saham Baju Kaus', asset_type: 'Saham/Usaha', start_date: '2026-01-18', due_date: '2026-12-31', principal_amount: 50000000, remaining_principal: 45000000, expected_return_pct: 12, realized_profit: 3000000, unit_info: 'Pengembalian 5jt', status: 'Berjalan', notes: 'Sisa modal 45jt' },
  { id: 'inv-2', name: 'Emas LM Arkana 10 Gram', asset_type: 'Emas', start_date: '2025-05-15', due_date: null, principal_amount: 18850000, remaining_principal: 18850000, expected_return_pct: 0, realized_profit: 0, unit_info: 'LM 10 Gr', status: 'Aktif', notes: 'Tabungan pendidikan Arkana' },
  { id: 'inv-3', name: 'Investasi Perumahan Bu Ami', asset_type: 'Proyek', start_date: '2025-01-27', due_date: '2025-04-27', principal_amount: 30000000, remaining_principal: 0, expected_return_pct: 12, realized_profit: 3600000, unit_info: 'Tempo 27 April / 12%', status: 'Lunas', notes: 'Sudah lunas' },
];

export const SEED_EVENTS = [
  { id: 'evt-1', event_name: 'Kompek UI 2026', date: '2026-01-18', title: 'Hotel Kartika One 5 Malam', amount: 3889036, split_count: 4, funding_source: 'CK 4 Orang', status: 'Lunas', notes: 'Per orang Rp 972.259' },
  { id: 'evt-2', event_name: 'Kompek UI 2026', date: '2026-01-18', title: 'Pesawat PLG - JKT + Toll', amount: 3894304, split_count: 1, funding_source: 'Sekolah', status: 'Lunas', notes: '' },
  { id: 'evt-3', event_name: 'Olimpiade UPI Bandung', date: '2026-08-06', title: 'Tiket Bus 4 Orang', amount: 2332200, split_count: 4, funding_source: 'Sekolah', status: 'Lunas', notes: 'Per orang Rp 583.050' },
  { id: 'evt-4', event_name: 'Olimpiade UPI Bandung', date: '2026-08-06', title: 'Hotel 2 Hari 2 Kamar', amount: 1471382, split_count: 4, funding_source: 'Talangan', status: 'Belum Reimburse', notes: 'Per orang Rp 367.846' },
];
