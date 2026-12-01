export function getCategoryStyle(category, isDark = false) {
  const map = {
    'Makan & Jajan': { bg: '#fff7ed', text: '#c2410c', darkBg: 'rgba(234,88,12,0.16)', darkText: '#fb923c' },
    'Kebutuhan Arkana': { bg: '#f5f3ff', text: '#6d28d9', darkBg: 'rgba(124,58,237,0.18)', darkText: '#c4b5fd' },
    'Hunian & Utilitas': { bg: '#eff6ff', text: '#1d4ed8', darkBg: 'rgba(37,99,235,0.18)', darkText: '#93c5fd' },
    'Transportasi': { bg: '#ecfeff', text: '#0e7490', darkBg: 'rgba(6,182,212,0.16)', darkText: '#67e8f9' },
    'Belanja & Pribadi': { bg: '#fdf2f8', text: '#be185d', darkBg: 'rgba(219,39,119,0.16)', darkText: '#f9a8d4' },
    'Keluarga & Sosial': { bg: '#ecfdf5', text: '#047857', darkBg: 'rgba(16,185,129,0.16)', darkText: '#6ee7b7' },
    'Kesehatan': { bg: '#fef2f2', text: '#b91c1c', darkBg: 'rgba(239,68,68,0.16)', darkText: '#fca5a5' },
    'Olahraga & Hiburan': { bg: '#fefce8', text: '#a16207', darkBg: 'rgba(234,179,8,0.16)', darkText: '#fde047' },
    'Investasi & Aset': { bg: '#f0fdfa', text: '#0f766e', darkBg: 'rgba(20,184,166,0.16)', darkText: '#5eead4' },
    'Gaji & Tunjangan': { bg: '#ecfdf5', text: '#047857', darkBg: 'rgba(16,185,129,0.18)', darkText: '#6ee7b7' },
    'Insentif & Honor': { bg: '#f0fdf4', text: '#15803d', darkBg: 'rgba(34,197,94,0.16)', darkText: '#86efac' },
    'Laba Investasi/Proyek': { bg: '#f0fdfa', text: '#0f766e', darkBg: 'rgba(20,184,166,0.18)', darkText: '#5eead4' },
    'Pengembalian Modal': { bg: '#eff6ff', text: '#1d4ed8', darkBg: 'rgba(59,130,246,0.16)', darkText: '#93c5fd' },
    'Mutasi Dompet': { bg: '#f1f5f9', text: '#334155', darkBg: 'rgba(148,163,184,0.16)', darkText: '#cbd5e1' },
  };

  const entry = map[category] || {
    bg: '#f1f5f9',
    text: '#475569',
    darkBg: 'rgba(148,163,184,0.14)',
    darkText: '#cbd5e1',
  };

  return {
    backgroundColor: isDark ? entry.darkBg : entry.bg,
    color: isDark ? entry.darkText : entry.text,
    border: 'none',
  };
}
