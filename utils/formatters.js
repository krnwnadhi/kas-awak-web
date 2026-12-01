export function formatRupiah(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatShortRupiah(amount) {
  const num = Number(amount) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(1)}M`;
  if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1)}jt`;
  if (abs >= 1_000) return `${sign}Rp ${(abs / 1_000).toFixed(0)}rb`;
  return `${sign}Rp ${abs}`;
}

export function normalizeWalletName(raw) {
  if (!raw) return 'Tunai';
  const s = String(raw).trim().toLowerCase();
  if (s.includes('arkana')) return 'BSI Arkana';
  if (s.includes('seabank') || s.includes('sea bank')) return 'SeaBank';
  if (s.includes('bsi')) return 'BSI AWAK';
  if (s.includes('bsb')) return 'BSB';
  if (s.includes('mandiri')) return 'Mandiri Adhi';
  if (s.includes('bank 9') || s.includes('jambi')) return 'Bank 9 Jambi';
  if (s.includes('ovo')) return 'OVO';
  if (s.includes('shopee') || s.includes('sopipay')) return 'ShopeePay';
  if (s.includes('gopay')) return 'GoPay';
  if (s.includes('tunai') || s === '-') return 'Tunai';
  return String(raw).trim();
}

export const EXPENSE_CATEGORIES = [
  'Makan & Jajan',
  'Kebutuhan Arkana',
  'Hunian & Utilitas',
  'Transportasi',
  'Belanja & Pribadi',
  'Keluarga & Sosial',
  'Kesehatan',
  'Olahraga & Hiburan',
  'Investasi & Aset',
  'Lainnya',
];

export const INCOME_CATEGORIES = [
  'Gaji & Tunjangan',
  'Insentif & Honor',
  'Laba Investasi/Proyek',
  'Pengembalian Modal',
  'Serba-serbi',
];

export function autoCategorize(title, type = 'expense') {
  const t = String(title || '').toLowerCase();
  if (type === 'income') {
    if (/(gaji|tpg|g13|g14|thr|asn|komite)/.test(t)) return 'Gaji & Tunjangan';
    if (/(insentif|honor|sertifikasi|pas|kbm|pkks|psg)/.test(t)) return 'Insentif & Honor';
    if (/(laba|bagi saham|profit|dividen)/.test(t)) return 'Laba Investasi/Proyek';
    if (/(pengembalian|modal)/.test(t)) return 'Pengembalian Modal';
    return 'Serba-serbi';
  }
  if (/(susu|popok|arka|arkana|baby|bayi|aqiqah)/.test(t)) return 'Kebutuhan Arkana';
  if (/(makan|kfc|kopi|pempek|bak mie|jajan|bolen|cake|duren|waroeng|somai|kue|basreng|cilok|pasar|dapur|indomaret|belanja bulanan|buah)/.test(t))
    return 'Makan & Jajan';
  if (/(kontrakan|listrik|galon|kebersihan|internet|im3|axis|paket|wifi|air)/.test(t))
    return 'Hunian & Utilitas';
  if (/(grab|ongkos|pesawat|bensin|bandara|transport|sewa motor|toll|bus|tiket)/.test(t))
    return 'Transportasi';
  if (/(baju|sepatu|jeans|jilbab|skincare|salon|parfum|potong rambut|koper|iphone|hp|shopee)/.test(t))
    return 'Belanja & Pribadi';
  if (/(zakat|papa|mama|mami|papi|amplop|kado|syukuran|nikah|thr keluar|ceka|pulang kampung)/.test(t))
    return 'Keluarga & Sosial';
  if (/(rs |apotik|dokter|obat|klinik|kamar rs)/.test(t)) return 'Kesehatan';
  if (/(padel|nonton|olah raga|hotel|liburan|wisata)/.test(t)) return 'Olahraga & Hiburan';
  if (/(investasi|proyek|emas|saham|lm |tanah)/.test(t)) return 'Investasi & Aset';
  return 'Lainnya';
}

export function isTransferTransaction(title) {
  const t = String(title || '').toLowerCase();
  return /(top up|topup|isi ovo|isi shopee|isi shopeepay|isi gopay|tarik tunai|tf ke rek|transfer shoppe)/.test(t);
}

export const MONTH_MAP = {
  januari: 1,
  februari: 2,
  maret: 3,
  april: 4,
  mei: 5,
  juni: 6,
  juli: 7,
  agustus: 8,
  september: 9,
  oktober: 10,
  november: 11,
  desember: 12,
};
