import * as XLSX from 'xlsx';
import {
  MONTH_MAP,
  normalizeWalletName,
  autoCategorize,
  isTransferTransaction,
} from './formatters';

function pad2(n) {
  return String(n).padStart(2, '0');
}

function parseExcelDate(val, fallbackYear, fallbackMonth) {
  if (!val) return `${fallbackYear}-${pad2(fallbackMonth)}-01`;
  if (typeof val === 'number') {
    if (val >= 1 && val <= 31) {
      return `${fallbackYear}-${pad2(fallbackMonth)}-${pad2(Math.floor(val))}`;
    }
    // Excel serial date
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed && parsed.y) {
      return `${parsed.y}-${pad2(parsed.m)}-${pad2(parsed.d)}`;
    }
  }
  const s = String(val).trim();
  const numDay = parseInt(s, 10);
  if (!isNaN(numDay) && numDay >= 1 && numDay <= 31 && s.length <= 2) {
    return `${fallbackYear}-${pad2(fallbackMonth)}-${pad2(numDay)}`;
  }
  // Format YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  return `${fallbackYear}-${pad2(fallbackMonth)}-01`;
}

/**
 * Parser khusus untuk file Pemasukan & Pengeluaran AWAK.xlsx
 * Membaca sheet tahunan (2023-2026), sheet Adhi, serta sheet kegiatan (Kompek UI, UPI)
 */
export async function parseAwakExcelFile(file) {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });

  const transactions = [];
  const investments = [];
  const eventExpenses = [];
  const detectedWallets = new Set();

  const yearSheetRegex = /^(20\d{2}|Adhi)$/i;

  workbook.SheetNames.forEach((sheetName) => {
    const ws = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });

    // 1. Sheet Buku Kas Tahunan & Pribadi Adhi
    if (yearSheetRegex.test(sheetName.trim())) {
      const isAdhiSheet = sheetName.trim().toLowerCase() === 'adhi';
      const defaultYear = isAdhiSheet ? 2023 : parseInt(sheetName.trim(), 10);
      let currentMonth = 1;
      let currentYear = defaultYear;

      rows.forEach((row, idx) => {
        const colA = row[0];
        const colB = row[1];
        const colC = row[2];
        const colD = row[3];
        const colE = row[4];
        const colF = row[5];

        // Deteksi header bulan: "Bulan Januari 2026" atau "Bulan Februari"
        if (typeof colA === 'string' && colA.toLowerCase().includes('bulan')) {
          const lower = colA.toLowerCase();
          Object.entries(MONTH_MAP).forEach(([mName, mNum]) => {
            if (lower.includes(mName)) currentMonth = mNum;
          });
          const yrMatch = lower.match(/(20\d{2})/);
          if (yrMatch) currentYear = parseInt(yrMatch[1], 10);
          return;
        }

        // Skip header kolom & baris total
        if (!colB) return;
        const title = String(colB).trim();
        if (title.toLowerCase() === 'transaksi') return;
        if (typeof colA === 'string' && colA.toLowerCase().includes('total')) return;

        const dateStr = parseExcelDate(colA, currentYear, currentMonth);
        const rawKet = colC ? String(colC).trim() : 'Tunai';
        const walletName = normalizeWalletName(rawKet);
        const masuk = typeof colD === 'number' ? colD : 0;
        const keluar = typeof colE === 'number' ? colE : 0;

        // Deteksi catatan Investasi/Proyek (contoh: colD = "LUNAS" / "BERJALAN" atau kata kunci proyek/emas)
        const colDStr = typeof colD === 'string' ? colD.trim().toUpperCase() : '';
        if (
          colDStr === 'LUNAS' ||
          colDStr === 'BERJALAN' ||
          (/(investasi|proyek|emas|bagi saham)/i.test(title) && (keluar >= 5000000 || masuk >= 5000000))
        ) {
          investments.push({
            id: `inv-${sheetName}-${idx}`,
            name: title,
            asset_type: /emas|lm/i.test(title) ? 'Emas' : /saham/i.test(title) ? 'Saham/Usaha' : 'Proyek',
            start_date: dateStr,
            due_date: null,
            principal_amount: keluar || masuk,
            remaining_principal: colDStr === 'LUNAS' ? 0 : keluar || 0,
            expected_return_pct: 0,
            realized_profit: masuk > 0 ? masuk : 0,
            unit_info: typeof colF === 'string' ? colF : '',
            status: colDStr === 'LUNAS' ? 'Lunas' : 'Berjalan',
            notes: `Diimpor dari sheet ${sheetName} (${rawKet})`,
          });
        }

        if (masuk <= 0 && keluar <= 0) return;

        detectedWallets.add(walletName);

        if (masuk > 0) {
          transactions.push({
            id: `tx-${sheetName}-${idx}-in`,
            date: dateStr,
            title,
            type: 'income',
            category: autoCategorize(title, 'income'),
            wallet_name: walletName,
            to_wallet_name: null,
            amount: Math.round(masuk),
            notes: rawKet !== walletName ? `Sumber asli: ${rawKet}` : '',
            recorded_by: isAdhiSheet ? 'Adhi' : 'Atikah',
          });
        }

        if (keluar > 0) {
          const isTransfer = isTransferTransaction(title);
          let toWallet = null;
          if (isTransfer) {
            if (/ovo/i.test(title)) toWallet = 'OVO';
            else if (/shopee|sopipay/i.test(title)) toWallet = 'ShopeePay';
            else if (/gopay/i.test(title)) toWallet = 'GoPay';
            else if (/tarik tunai/i.test(title)) toWallet = 'Tunai';
            else toWallet = 'BSI AWAK';
          }

          transactions.push({
            id: `tx-${sheetName}-${idx}-out`,
            date: dateStr,
            title,
            type: isTransfer ? 'transfer' : 'expense',
            category: isTransfer ? 'Mutasi Dompet' : autoCategorize(title, 'expense'),
            wallet_name: walletName,
            to_wallet_name: toWallet,
            amount: Math.round(keluar),
            notes: rawKet !== walletName ? `Keterangan asli: ${rawKet}` : '',
            recorded_by: isAdhiSheet ? 'Adhi' : 'Atikah',
          });
        }
      });
    } else {
      // 2. Sheet Kegiatan / Event (Kompek UI, UPI-11 Agt, Sheet14)
      const eventTitle =
        sheetName.toLowerCase() === 'sheet14' ? 'UPI Bandung (Operasional)' : sheetName;

      rows.forEach((row, idx) => {
        if (idx < 2) return;
        const b = row[1];
        if (!b || typeof b !== 'string') return;
        const lowerB = b.toLowerCase();
        if (lowerB === 'transaksi' || lowerB.includes('total')) return;

        // Cari nominal di kolom E (idx 4) atau C (idx 2)
        const nominal =
          typeof row[4] === 'number' && row[4] > 0
            ? row[4]
            : typeof row[2] === 'number' && row[2] > 0
            ? row[2]
            : 0;

        if (nominal > 0) {
          eventExpenses.push({
            id: `evt-${sheetName}-${idx}`,
            event_name: eventTitle,
            date: parseExcelDate(row[0], 2026, sheetName.toLowerCase().includes('upi') ? 8 : 1),
            title: b.trim(),
            amount: Math.round(nominal),
            split_count: /4 orang|dibagi 4/i.test(b) ? 4 : 1,
            funding_source: typeof row[2] === 'string' ? row[2] : 'Sekolah / Talangan',
            status: 'Lunas',
            notes: `Diimpor dari sheet ${sheetName}`,
          });
        }
      });
    }
  });

  // Urutkan transaksi terbaru di atas
  transactions.sort((a, b) => b.date.localeCompare(a.date));

  return {
    transactions,
    investments,
    eventExpenses,
    detectedWallets: Array.from(detectedWallets),
    summary: {
      sheetCount: workbook.SheetNames.length,
      txCount: transactions.length,
      invCount: investments.length,
      eventCount: eventExpenses.length,
    },
  };
}

/**
 * Ekspor seluruh data web ke file Excel (.xlsx) rapi multi-sheet
 */
export function exportToExcel({ transactions, wallets, investments, eventExpenses }) {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Transaksi
  const txRows = transactions.map((t) => ({
    Tanggal: t.date,
    Transaksi: t.title,
    Jenis: t.type === 'income' ? 'Pemasukan' : t.type === 'expense' ? 'Pengeluaran' : 'Mutasi',
    Kategori: t.category,
    Dompet: t.wallet_name,
    'Dompet Tujuan': t.to_wallet_name || '-',
    'Kas Masuk': t.type === 'income' ? t.amount : 0,
    'Kas Keluar': t.type === 'expense' ? t.amount : 0,
    Nominal: t.amount,
    Pencatat: t.recorded_by,
    Catatan: t.notes || '',
  }));
  const wsTx = XLSX.utils.json_to_sheet(txRows);
  XLSX.utils.book_append_sheet(wb, wsTx, 'Transaksi');

  // Sheet 2: Saldo Dompet
  const walletRows = wallets.map((w) => ({
    'Nama Dompet': w.name,
    Pemilik: w.owner,
    Tipe: w.type,
    'Saldo Saat Ini': w.currentBalance ?? w.initial_balance,
  }));
  const wsWallets = XLSX.utils.json_to_sheet(walletRows);
  XLSX.utils.book_append_sheet(wb, wsWallets, 'Dompet');

  // Sheet 3: Investasi & Aset
  const invRows = investments.map((i) => ({
    'Nama Investasi/Proyek': i.name,
    Jenis: i.asset_type,
    'Tanggal Mulai': i.start_date,
    'Modal Awal': i.principal_amount,
    'Sisa Modal': i.remaining_principal,
    'Laba Terealisasi': i.realized_profit,
    'Info/Tempo': i.unit_info,
    Status: i.status,
  }));
  const wsInv = XLSX.utils.json_to_sheet(invRows);
  XLSX.utils.book_append_sheet(wb, wsInv, 'Investasi');

  // Sheet 4: Kegiatan & Reimburse
  const evtRows = eventExpenses.map((e) => ({
    Kegiatan: e.event_name,
    Tanggal: e.date,
    Pengeluaran: e.title,
    'Total Biaya': e.amount,
    'Dibagi (Orang)': e.split_count,
    'Biaya Per Orang': Math.round(e.amount / (e.split_count || 1)),
    Sumber: e.funding_source,
    Status: e.status,
  }));
  const wsEvt = XLSX.utils.json_to_sheet(evtRows);
  XLSX.utils.book_append_sheet(wb, wsEvt, 'Kegiatan');

  const today = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Laporan_Kas_AWAK_${today}.xlsx`);
}
