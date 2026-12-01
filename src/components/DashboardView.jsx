import React, { useMemo, useState } from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Stack,
  Box,
  Chip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Button,
  Divider,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  LinearProgress,
  ToggleButtonGroup,
  ToggleButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  useTheme,
} from '@mui/material';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import SavingsIcon from '@mui/icons-material/Savings';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import NotificationsIcon from '@mui/icons-material/Notifications';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { useFinance } from '../context/FinanceContext';
import { formatRupiah, formatShortRupiah } from '../utils/formatters';
import { getCategoryStyle } from '../utils/categoryColors';
import { StaggerItem } from './Motion';

const PIE_COLORS = ['#0f766e', '#2563eb', '#f59e0b', '#e11d48', '#7c3aed', '#0891b2'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
const MONTHS_FULL = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

function KpiCard({ label, value, subtext, icon, accentColor, iconBg, badge, index, onClick }) {
  return (
    <StaggerItem index={index}>
      <Card
        onClick={onClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick?.();
          }
        }}
        sx={{
          height: '100%',
          cursor: 'pointer',
          userSelect: 'none',
          '&:hover': {
            transform: 'translateY(-2px)',
            borderColor: accentColor || 'primary.main',
          },
          '&:active': {
            transform: 'translateY(0px) scale(0.99)',
          },
        }}
      >
        <CardContent sx={{ p: 2.4 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
            <Typography
              variant="caption"
              color="text.secondary"
              fontWeight={700}
              sx={{ letterSpacing: '0.03em' }}
            >
              {label}
            </Typography>
            <Box
              sx={{
                width: 34,
                height: 34,
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: iconBg,
                color: accentColor,
              }}
            >
              {icon}
            </Box>
          </Stack>

          <Typography
            className="font-mono-num"
            variant="h5"
            sx={{
              fontWeight: 700,
              fontSize: { xs: '1.2rem', sm: '1.3rem' },
              color: accentColor || 'text.primary',
              mb: 0.8,
            }}
          >
            {value}
          </Typography>

          <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
            <Typography variant="caption" color="text.secondary" noWrap>
              {subtext}
            </Typography>
            {badge || (
              <Typography
                variant="caption"
                sx={{
                  fontSize: 10.5,
                  fontWeight: 600,
                  color: 'text.secondary',
                  opacity: 0.75,
                  whiteSpace: 'nowrap',
                }}
              >
                Rincian →
              </Typography>
            )}
          </Stack>
        </CardContent>
      </Card>
    </StaggerItem>
  );
}

export default function DashboardView({ onNavigate }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { wallets, transactions, investments, currentUser } = useFinance();

  const availableYears = useMemo(() => {
    const yrs = new Set(transactions.map((t) => t.date?.slice(0, 4)).filter(Boolean));
    if (yrs.size === 0) yrs.add('2026');
    return Array.from(yrs).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const [selectedYear, setSelectedYear] = useState(availableYears[0] || '2026');
  const [selectedMonth, setSelectedMonth] = useState('ALL'); // 'ALL' atau '01'..'12'

  // State Modal Detail KPI: null | 'wallets' | 'income' | 'expense' | 'surplus'
  const [activeDetail, setActiveDetail] = useState(null);
  const [detailSort, setDetailSort] = useState('amount'); // 'amount' | 'date'

  const yearTx = useMemo(
    () => transactions.filter((t) => t.date?.startsWith(selectedYear)),
    [transactions, selectedYear]
  );

  // Transaksi terfilter (Tahunan atau Bulanan)
  const periodTx = useMemo(() => {
    if (selectedMonth === 'ALL') return yearTx;
    const prefix = `${selectedYear}-${selectedMonth}`;
    return yearTx.filter((t) => t.date?.startsWith(prefix));
  }, [yearTx, selectedYear, selectedMonth]);

  // Perbandingan vs bulan sebelumnya (MoM) ketika bulan dipilih
  const prevMonthStats = useMemo(() => {
    if (selectedMonth === 'ALL') return null;
    const mInt = parseInt(selectedMonth, 10);
    const prevDate = new Date(parseInt(selectedYear, 10), mInt - 2, 1);
    const prevPrefix = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
    let income = 0;
    let expense = 0;
    transactions
      .filter((t) => t.date?.startsWith(prevPrefix))
      .forEach((t) => {
        if (t.type === 'income') income += Number(t.amount) || 0;
        if (t.type === 'expense') expense += Number(t.amount) || 0;
      });
    return { income, expense, surplus: income - expense, label: MONTHS_SHORT[prevDate.getMonth()] };
  }, [transactions, selectedYear, selectedMonth]);

  const stats = useMemo(() => {
    let income = 0;
    let expense = 0;
    periodTx.forEach((t) => {
      if (t.type === 'income') income += Number(t.amount) || 0;
      if (t.type === 'expense') expense += Number(t.amount) || 0;
    });
    const surplus = income - expense;
    const savingRate = income > 0 ? Math.round((surplus / income) * 100) : 0;

    let expenseDeltaPct = null;
    if (prevMonthStats && prevMonthStats.expense > 0) {
      expenseDeltaPct = Math.round(((expense - prevMonthStats.expense) / prevMonthStats.expense) * 100);
    }

    return { income, expense, surplus, savingRate, expenseDeltaPct };
  }, [periodTx, prevMonthStats]);

  const totalWalletBalance = useMemo(
    () => wallets.reduce((acc, w) => acc + (Number(w.currentBalance) || 0), 0),
    [wallets]
  );

  const activeInvestmentsList = useMemo(
    () => investments.filter((i) => i.status !== 'Lunas'),
    [investments]
  );

  const totalActiveInvestments = useMemo(
    () => activeInvestmentsList.reduce((acc, i) => acc + (Number(i.remaining_principal) || 0), 0),
    [activeInvestmentsList]
  );

  // Breakdown Pemasukan & Pengeluaran untuk Modal Detail
  const incomeBreakdown = useMemo(() => {
    const items = periodTx.filter((t) => t.type === 'income');
    const byCat = {};
    items.forEach((t) => {
      const cat = t.category || 'Lainnya';
      if (!byCat[cat]) byCat[cat] = { name: cat, total: 0, count: 0 };
      byCat[cat].total += Number(t.amount) || 0;
      byCat[cat].count += 1;
    });
    const categories = Object.values(byCat).sort((a, b) => b.total - a.total);
    const sortedItems = [...items].sort((a, b) =>
      detailSort === 'amount'
        ? (Number(b.amount) || 0) - (Number(a.amount) || 0)
        : (b.date || '').localeCompare(a.date || '')
    );
    return { categories, items: sortedItems };
  }, [periodTx, detailSort]);

  const expenseBreakdown = useMemo(() => {
    const items = periodTx.filter((t) => t.type === 'expense');
    const byCat = {};
    items.forEach((t) => {
      const cat = t.category || 'Lainnya';
      if (!byCat[cat]) byCat[cat] = { name: cat, total: 0, count: 0 };
      byCat[cat].total += Number(t.amount) || 0;
      byCat[cat].count += 1;
    });
    const categories = Object.values(byCat).sort((a, b) => b.total - a.total);
    const sortedItems = [...items].sort((a, b) =>
      detailSort === 'amount'
        ? (Number(b.amount) || 0) - (Number(a.amount) || 0)
        : (b.date || '').localeCompare(a.date || '')
    );
    return { categories, items: sortedItems };
  }, [periodTx, detailSort]);

  // Pengingat Jatuh Tempo Investasi
  const dueReminders = useMemo(() => {
    const today = new Date();
    return investments.filter((inv) => {
      if (inv.status === 'Lunas' || !inv.due_date) return false;
      const diffDays = Math.ceil((new Date(inv.due_date) - today) / (1000 * 60 * 60 * 24));
      return diffDays <= 30;
    });
  }, [investments]);

  const monthlyChartData = useMemo(() => {
    const arr = MONTHS_SHORT.map((name, idx) => ({
      bulan: name,
      monthNum: idx + 1,
      Pemasukan: 0,
      Pengeluaran: 0,
      Surplus: 0,
    }));
    yearTx.forEach((t) => {
      const m = parseInt(t.date?.slice(5, 7), 10);
      if (m >= 1 && m <= 12) {
        if (t.type === 'income') arr[m - 1].Pemasukan += Number(t.amount) || 0;
        if (t.type === 'expense') arr[m - 1].Pengeluaran += Number(t.amount) || 0;
      }
    });
    arr.forEach((row) => {
      row.Surplus = row.Pemasukan - row.Pengeluaran;
    });
    return arr;
  }, [yearTx]);

  const categoryPieData = useMemo(() => {
    return expenseBreakdown.categories
      .map((c) => ({ name: c.name, value: c.total }))
      .slice(0, 6);
  }, [expenseBreakdown]);

  const periodLabel =
    selectedMonth === 'ALL'
      ? selectedYear
      : `${MONTHS_FULL[parseInt(selectedMonth, 10) - 1]} ${selectedYear}`;

  const periodShortLabel =
    selectedMonth === 'ALL'
      ? selectedYear
      : `${MONTHS_SHORT[parseInt(selectedMonth, 10) - 1]} ${selectedYear}`;

  const tooltipStyle = {
    backgroundColor: theme.palette.background.paper,
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 10,
    fontSize: 12.5,
    boxShadow: isDark ? '0 10px 25px rgba(0,0,0,0.5)' : '0 10px 25px rgba(0,0,0,0.08)',
  };

  // Konfigurasi judul modal aktif
  const modalMeta = {
    wallets: {
      title: 'Rincian Total Saldo Dompet',
      subtitle: 'Akumulasi saldo seluruh rekening, tunai, dan e-wallet yang aktif saat ini',
      total: formatRupiah(totalWalletBalance),
      color: 'primary.main',
      actionLabel: currentUser?.role === 'admin' ? 'Kelola & Rekonsiliasi Dompet →' : null,
      actionTab: 'users',
    },
    income: {
      title: `Rincian Pemasukan — ${periodLabel}`,
      subtitle: `${incomeBreakdown.items.length} transaksi masuk yang tercatat pada periode ini`,
      total: formatRupiah(stats.income),
      color: 'success.main',
      actionLabel: 'Buka Buku Transaksi →',
      actionTab: 'transactions',
    },
    expense: {
      title: `Rincian Pengeluaran — ${periodLabel}`,
      subtitle: `${expenseBreakdown.items.length} transaksi keluar yang tercatat pada periode ini`,
      total: formatRupiah(stats.expense),
      color: 'error.main',
      actionLabel: 'Buka Buku Transaksi →',
      actionTab: 'transactions',
    },
    surplus: {
      title: `Analisis Surplus Bersih — ${periodLabel}`,
      subtitle: 'Selisih antara total pemasukan dan total pengeluaran pada periode terpilih',
      total: formatRupiah(stats.surplus),
      color: stats.surplus >= 0 ? 'secondary.main' : 'error.main',
      actionLabel: currentUser?.role === 'admin' ? 'Cek Anggaran Bulanan →' : null,
      actionTab: 'budgets',
    },
  };

  const currentModal = activeDetail ? modalMeta[activeDetail] : null;

  return (
    <Stack spacing={3}>
      {/* Header + Filter Tahun & Bulan */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'flex-end' }}
        spacing={2}
      >
        <Box>
          <Typography variant="h5" gutterBottom sx={{ mb: 0.3 }}>
            Ringkasan Keuangan
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Halo {currentUser?.name?.split(' ')[0]}, klik salah satu kartu di bawah untuk melihat rincian sumber angkanya ({periodLabel}).
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.2} alignItems="center" flexWrap="wrap">
          <FormControl size="small" sx={{ minWidth: 135 }}>
            <InputLabel>Bulan</InputLabel>
            <Select value={selectedMonth} label="Bulan" onChange={(e) => setSelectedMonth(e.target.value)}>
              <MenuItem value="ALL">Semua Bulan</MenuItem>
              {MONTHS_FULL.map((m, idx) => (
                <MenuItem key={m} value={String(idx + 1).padStart(2, '0')}>
                  {m}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 100 }}>
            <InputLabel>Tahun</InputLabel>
            <Select value={selectedYear} label="Tahun" onChange={(e) => setSelectedYear(e.target.value)}>
              {availableYears.map((y) => (
                <MenuItem key={y} value={y}>{y}</MenuItem>
              ))}
            </Select>
          </FormControl>
          {currentUser?.role === 'admin' && (
            <Button
              variant="contained"
              size="small"
              startIcon={<UploadFileIcon sx={{ fontSize: 16 }} />}
              onClick={() => onNavigate('import-export')}
              sx={{ py: 0.9 }}
            >
              Excel
            </Button>
          )}
        </Stack>
      </Stack>

      {/* Banner Pengingat Jatuh Tempo Investasi */}
      {currentUser?.role === 'admin' && dueReminders.length > 0 && (
        <Alert
          severity="warning"
          icon={<NotificationsIcon fontSize="small" />}
          action={
            <Button color="inherit" size="small" onClick={() => onNavigate('investments')}>
              Cek Investasi
            </Button>
          }
          sx={{ borderRadius: 2.5 }}
        >
          <strong>Pengingat Jatuh Tempo:</strong>{' '}
          {dueReminders.map((r) => `${r.name} (tempo ${r.due_date})`).join(', ')}.
        </Alert>
      )}

      {/* 4 Kartu KPI Interaktif (Klik untuk membuka Modal Rincian) */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            index={0}
            label="TOTAL SALDO DOMPET"
            value={formatRupiah(totalWalletBalance)}
            subtext={
              currentUser?.role === 'admin'
                ? `+ Aset aktif ${formatShortRupiah(totalActiveInvestments)}`
                : `${wallets.length} dompet aktif`
            }
            icon={<AccountBalanceIcon sx={{ fontSize: 18 }} />}
            accentColor="primary.main"
            iconBg={isDark ? 'rgba(20, 184, 166, 0.16)' : 'rgba(15, 118, 110, 0.1)'}
            onClick={() => setActiveDetail('wallets')}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            index={1}
            label={`PEMASUKAN (${periodShortLabel})`}
            value={formatRupiah(stats.income)}
            subtext={`${incomeBreakdown.items.length} transaksi masuk`}
            icon={<ArrowUpwardIcon sx={{ fontSize: 18 }} />}
            accentColor="success.main"
            iconBg={isDark ? 'rgba(52, 211, 153, 0.16)' : 'rgba(5, 150, 105, 0.1)'}
            onClick={() => setActiveDetail('income')}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            index={2}
            label={`PENGELUARAN (${periodShortLabel})`}
            value={formatRupiah(stats.expense)}
            subtext={
              prevMonthStats
                ? `vs ${prevMonthStats.label}: ${formatShortRupiah(prevMonthStats.expense)}`
                : `${expenseBreakdown.items.length} transaksi keluar`
            }
            icon={<ArrowDownwardIcon sx={{ fontSize: 18 }} />}
            accentColor="error.main"
            iconBg={isDark ? 'rgba(251, 113, 133, 0.16)' : 'rgba(225, 29, 72, 0.1)'}
            badge={
              stats.expenseDeltaPct !== null ? (
                <Chip
                  size="small"
                  label={`${stats.expenseDeltaPct > 0 ? '+' : ''}${stats.expenseDeltaPct}%`}
                  color={stats.expenseDeltaPct > 0 ? 'error' : 'success'}
                  variant="outlined"
                  sx={{ height: 20, fontSize: 10.5, fontWeight: 700 }}
                />
              ) : null
            }
            onClick={() => setActiveDetail('expense')}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            index={3}
            label="SURPLUS BERSIH"
            value={formatRupiah(stats.surplus)}
            subtext="Rasio tabungan"
            icon={<SavingsIcon sx={{ fontSize: 18 }} />}
            accentColor={stats.surplus >= 0 ? 'secondary.main' : 'error.main'}
            iconBg={isDark ? 'rgba(96, 165, 250, 0.16)' : 'rgba(37, 99, 235, 0.1)'}
            badge={
              <Chip
                size="small"
                label={`${stats.savingRate}%`}
                color={stats.savingRate >= 20 ? 'success' : 'warning'}
                variant="outlined"
                sx={{ height: 20, fontSize: 11, fontWeight: 700 }}
              />
            }
            onClick={() => setActiveDetail('surplus')}
          />
        </Grid>
      </Grid>

      {/* Dompet & Rekening */}
      <StaggerItem index={4}>
        <Card>
          <CardContent sx={{ p: 2.5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6">Dompet & Rekening</Typography>
              <Typography variant="caption" color="text.secondary">
                {wallets.length} akun aktif
              </Typography>
            </Stack>
            <Grid container spacing={1.5}>
              {wallets.map((w) => (
                <Grid size={{ xs: 6, sm: 4, md: 3, lg: 2.4 }} key={w.id}>
                  <Box
                    onClick={() => setActiveDetail('wallets')}
                    sx={{
                      p: 1.75,
                      borderRadius: 2.2,
                      border: '1px solid',
                      borderColor: 'divider',
                      bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#fcfcfd',
                      cursor: 'pointer',
                      transition: 'border-color 160ms ease, transform 160ms ease',
                      '&:hover': {
                        borderColor: w.color || 'primary.main',
                        transform: 'translateY(-1px)',
                      },
                    }}
                  >
                    <Stack direction="row" alignItems="center" spacing={0.8} mb={0.5}>
                      <Box
                        sx={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          bgcolor: w.color || '#0f766e',
                          flexShrink: 0,
                        }}
                      />
                      <Typography variant="caption" color="text.secondary" noWrap>
                        {w.owner}
                      </Typography>
                    </Stack>
                    <Typography variant="body2" fontWeight={600} noWrap>
                      {w.name}
                    </Typography>
                    <Typography
                      className="font-mono-num"
                      variant="body2"
                      fontWeight={700}
                      mt={0.8}
                      sx={{ fontSize: '0.92rem' }}
                    >
                      {formatRupiah(w.currentBalance)}
                    </Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </CardContent>
        </Card>
      </StaggerItem>

      {/* Grafik Arus Kas & Kategori */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <StaggerItem index={5}>
            <Card sx={{ height: '100%' }}>
              <CardContent sx={{ p: 2.5 }}>
                <Typography variant="h6" mb={2.2}>
                  Arus Kas Bulanan ({selectedYear})
                </Typography>
                <Box sx={{ width: '100%', height: 290 }}>
                  <ResponsiveContainer>
                    <BarChart data={monthlyChartData} barGap={4}>
                      <CartesianGrid
                        vertical={false}
                        strokeDasharray="3 3"
                        stroke={isDark ? 'rgba(255,255,255,0.07)' : '#f1f5f9'}
                      />
                      <XAxis
                        dataKey="bulan"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: theme.palette.text.secondary, fontSize: 12 }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => formatShortRupiah(v)}
                        width={72}
                        tick={{ fill: theme.palette.text.secondary, fontSize: 11.5 }}
                      />
                      <Tooltip
                        cursor={{ fill: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.03)' }}
                        contentStyle={tooltipStyle}
                        formatter={(val) => formatRupiah(val)}
                      />
                      <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                      <Bar
                        dataKey="Pemasukan"
                        fill={theme.palette.success.main}
                        radius={[4, 4, 0, 0]}
                        maxBarSize={24}
                      />
                      <Bar
                        dataKey="Pengeluaran"
                        fill={theme.palette.error.main}
                        radius={[4, 4, 0, 0]}
                        maxBarSize={24}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              </CardContent>
            </Card>
          </StaggerItem>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <StaggerItem index={6}>
            <Card sx={{ height: '100%' }}>
              <CardContent sx={{ p: 2.5 }}>
                <Typography variant="h6" mb={2}>
                  Proporsi Pengeluaran ({periodShortLabel})
                </Typography>
                {categoryPieData.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    Belum ada data pengeluaran pada periode {periodLabel}.
                  </Typography>
                ) : (
                  <Box sx={{ width: '100%', height: 290 }}>
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie
                          data={categoryPieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="44%"
                          outerRadius={82}
                          innerRadius={52}
                          paddingAngle={2}
                          stroke="none"
                        >
                          {categoryPieData.map((_, idx) => (
                            <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={tooltipStyle} formatter={(val) => formatRupiah(val)} />
                        <Legend wrapperStyle={{ fontSize: 11.5 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </Box>
                )}
              </CardContent>
            </Card>
          </StaggerItem>
        </Grid>
      </Grid>

      {/* Aktivitas Terbaru */}
      <StaggerItem index={7}>
        <Card>
          <CardContent sx={{ p: 2.5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
              <Typography variant="h6">Aktivitas Terbaru</Typography>
              <Button size="small" color="primary" onClick={() => onNavigate('transactions')}>
                Lihat semua →
              </Button>
            </Stack>
            <Divider />
            <Stack divider={<Divider />}>
              {periodTx.slice(0, 6).map((t) => (
                <Stack
                  key={t.id}
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{
                    py: 1.4,
                    px: 1,
                    mx: -1,
                    borderRadius: 1.5,
                    transition: 'background-color 140ms ease',
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                >
                  <Box sx={{ minWidth: 0, pr: 2 }}>
                    <Stack direction="row" spacing={1} alignItems="center" mb={0.3}>
                      <Typography variant="body2" fontWeight={600} noWrap>
                        {t.title}
                      </Typography>
                      <Chip
                        label={t.category}
                        size="small"
                        sx={{ ...getCategoryStyle(t.category, isDark), height: 20, fontSize: 10.5 }}
                      />
                    </Stack>
                    <Typography variant="caption" color="text.secondary" noWrap display="block">
                      {t.date} • {t.wallet_name}
                      {t.to_wallet_name ? ` → ${t.to_wallet_name}` : ''} • {t.recorded_by}
                    </Typography>
                  </Box>
                  <Typography
                    className="font-mono-num"
                    variant="body2"
                    fontWeight={700}
                    sx={{ whiteSpace: 'nowrap' }}
                    color={
                      t.type === 'income'
                        ? 'success.main'
                        : t.type === 'expense'
                        ? 'error.main'
                        : 'secondary.main'
                    }
                  >
                    {t.type === 'income' ? '+' : t.type === 'expense' ? '-' : '⇄'}{' '}
                    {formatRupiah(t.amount)}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </CardContent>
        </Card>
      </StaggerItem>

      {/* =====================================================================
          MODAL DETAIL KPI (Total Dompet / Pemasukan / Pengeluaran / Surplus)
         ===================================================================== */}
      <Dialog
        open={Boolean(activeDetail)}
        onClose={() => setActiveDetail(null)}
        maxWidth="md"
        fullWidth
        scroll="paper"
      >
        {currentModal && (
          <>
            <DialogTitle sx={{ pb: 1.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
                <Box>
                  <Typography variant="h6" fontWeight={700}>
                    {currentModal.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {currentModal.subtitle}
                  </Typography>
                </Box>
                <IconButton
                  size="small"
                  onClick={() => setActiveDetail(null)}
                  aria-label="Tutup dialog"
                  sx={{ mt: -0.5, mr: -0.5 }}
                >
                  ✕
                </IconButton>
              </Stack>

              <Box
                sx={{
                  mt: 2,
                  p: 1.8,
                  borderRadius: 2,
                  bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                  border: '1px solid',
                  borderColor: 'divider',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 1,
                }}
              >
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  TOTAL AKUMULASI
                </Typography>
                <Typography
                  className="font-mono-num"
                  variant="h5"
                  fontWeight={800}
                  color={currentModal.color}
                >
                  {currentModal.total}
                </Typography>
              </Box>
            </DialogTitle>

            <DialogContent dividers>
              {/* 1. DETAIL TOTAL SALDO DOMPET */}
              {activeDetail === 'wallets' && (
                <Stack spacing={2.5}>
                  <Alert severity="info" sx={{ borderRadius: 2 }}>
                    <strong>Asal Angka:</strong> Jumlah saldo seluruh dompet aktif (Saldo Awal Rekonsiliasi
                    ditambah pemasukan/mutasi masuk dan dikurangi pengeluaran/mutasi keluar yang diinput di web).
                  </Alert>

                  <Stack spacing={1.5}>
                    {[...wallets]
                      .sort((a, b) => (Number(b.currentBalance) || 0) - (Number(a.currentBalance) || 0))
                      .map((w) => {
                        const bal = Number(w.currentBalance) || 0;
                        const pct =
                          totalWalletBalance > 0 ? Math.max(0, Math.round((bal / totalWalletBalance) * 100)) : 0;
                        return (
                          <Box
                            key={w.id}
                            sx={{
                              p: 1.6,
                              borderRadius: 2,
                              border: '1px solid',
                              borderColor: 'divider',
                            }}
                          >
                            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.8}>
                              <Stack direction="row" spacing={1} alignItems="center">
                                <Box
                                  sx={{
                                    width: 10,
                                    height: 10,
                                    borderRadius: '50%',
                                    bgcolor: w.color || 'primary.main',
                                  }}
                                />
                                <Box>
                                  <Typography variant="body2" fontWeight={700}>
                                    {w.name}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    Pemilik: {w.owner} • Tipe: {w.type.toUpperCase()}
                                  </Typography>
                                </Box>
                              </Stack>
                              <Box textAlign="right">
                                <Typography className="font-mono-num" variant="body2" fontWeight={700}>
                                  {formatRupiah(bal)}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {pct}% dari total
                                </Typography>
                              </Box>
                            </Stack>
                            <LinearProgress
                              variant="determinate"
                              value={Math.min(100, pct)}
                              sx={{
                                height: 6,
                                borderRadius: 3,
                                bgcolor: 'action.hover',
                                '& .MuiLinearProgress-bar': { bgcolor: w.color || 'primary.main' },
                              }}
                            />
                          </Box>
                        );
                      })}
                  </Stack>

                  {currentUser?.role === 'admin' && (
                    <>
                      <Divider />
                      <Box>
                        <Typography variant="subtitle2" fontWeight={700} mb={1}>
                          Investasi & Aset Aktif (Di Luar Saldo Dompet)
                        </Typography>
                        {activeInvestmentsList.length === 0 ? (
                          <Typography variant="body2" color="text.secondary">
                            Tidak ada investasi/aset aktif berjalan saat ini.
                          </Typography>
                        ) : (
                          <Stack spacing={1}>
                            {activeInvestmentsList.map((inv) => (
                              <Stack
                                key={inv.id}
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                                sx={{ p: 1.2, borderRadius: 1.8, bgcolor: 'action.hover' }}
                              >
                                <Box>
                                  <Typography variant="body2" fontWeight={600}>
                                    {inv.name}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    {inv.asset_type} • {inv.status}
                                    {inv.unit_info ? ` • ${inv.unit_info}` : ''}
                                  </Typography>
                                </Box>
                                <Typography className="font-mono-num" variant="body2" fontWeight={700} color="primary.main">
                                  {formatRupiah(inv.remaining_principal)}
                                </Typography>
                              </Stack>
                            ))}
                            <Stack
                              direction="row"
                              justifyContent="space-between"
                              alignItems="center"
                              sx={{ pt: 1.2 }}
                            >
                              <Typography variant="body2" fontWeight={700}>
                                Estimasi Total Kekayaan (Dompet + Aset Aktif)
                              </Typography>
                              <Typography className="font-mono-num" variant="subtitle1" fontWeight={800} color="primary.main">
                                {formatRupiah(totalWalletBalance + totalActiveInvestments)}
                              </Typography>
                            </Stack>
                          </Stack>
                        )}
                      </Box>
                    </>
                  )}
                </Stack>
              )}

              {/* 2 & 3. DETAIL PEMASUKAN / PENGELUARAN */}
              {(activeDetail === 'income' || activeDetail === 'expense') && (() => {
                const isInc = activeDetail === 'income';
                const breakdown = isInc ? incomeBreakdown : expenseBreakdown;
                const grandTotal = isInc ? stats.income : stats.expense;

                return (
                  <Stack spacing={2.5}>
                    {!isInc && prevMonthStats && (
                      <Alert severity={stats.expense > prevMonthStats.expense ? 'warning' : 'success'} sx={{ borderRadius: 2 }}>
                        Dibandingkan bulan <strong>{prevMonthStats.label}</strong> ({formatRupiah(prevMonthStats.expense)}),
                        pengeluaran periode ini{' '}
                        <strong>
                          {stats.expense >= prevMonthStats.expense ? 'naik' : 'turun'}{' '}
                          {formatRupiah(Math.abs(stats.expense - prevMonthStats.expense))}
                        </strong>
                        {stats.expenseDeltaPct !== null ? ` (${stats.expenseDeltaPct > 0 ? '+' : ''}${stats.expenseDeltaPct}%)` : ''}.
                      </Alert>
                    )}

                    {/* Ringkasan per Kategori */}
                    <Box>
                      <Typography variant="subtitle2" fontWeight={700} mb={1.5}>
                        {isInc ? 'Sumber Pemasukan per Kategori' : 'Pengeluaran per Kategori'}
                      </Typography>
                      {breakdown.categories.length === 0 ? (
                        <Typography variant="body2" color="text.secondary">
                          Belum ada data {isInc ? 'pemasukan' : 'pengeluaran'} pada periode {periodLabel}.
                        </Typography>
                      ) : (
                        <Stack spacing={1.2}>
                          {breakdown.categories.map((cat) => {
                            const pct = grandTotal > 0 ? Math.round((cat.total / grandTotal) * 100) : 0;
                            return (
                              <Box key={cat.name}>
                                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.5}>
                                  <Stack direction="row" spacing={1} alignItems="center">
                                    <Chip
                                      label={cat.name}
                                      size="small"
                                      sx={{ ...getCategoryStyle(cat.name, isDark), height: 22, fontSize: 11 }}
                                    />
                                    <Typography variant="caption" color="text.secondary">
                                      ({cat.count}x)
                                    </Typography>
                                  </Stack>
                                  <Typography className="font-mono-num" variant="body2" fontWeight={700}>
                                    {formatRupiah(cat.total)}{' '}
                                    <Typography component="span" variant="caption" color="text.secondary">
                                      ({pct}%)
                                    </Typography>
                                  </Typography>
                                </Stack>
                                <LinearProgress
                                  variant="determinate"
                                  value={pct}
                                  color={isInc ? 'success' : 'error'}
                                  sx={{ height: 5, borderRadius: 3 }}
                                />
                              </Box>
                            );
                          })}
                        </Stack>
                      )}
                    </Box>

                    <Divider />

                    {/* Daftar Rincian Transaksi */}
                    <Box>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5} flexWrap="wrap" gap={1}>
                        <Typography variant="subtitle2" fontWeight={700}>
                          Daftar Transaksi ({breakdown.items.length})
                        </Typography>
                        <ToggleButtonGroup
                          size="small"
                          exclusive
                          value={detailSort}
                          onChange={(_, val) => val && setDetailSort(val)}
                        >
                          <ToggleButton value="amount" sx={{ py: 0.3, px: 1.2, fontSize: 11.5 }}>
                            Nominal Terbesar
                          </ToggleButton>
                          <ToggleButton value="date" sx={{ py: 0.3, px: 1.2, fontSize: 11.5 }}>
                            Tanggal Terbaru
                          </ToggleButton>
                        </ToggleButtonGroup>
                      </Stack>

                      {breakdown.items.length === 0 ? (
                        <Typography variant="body2" color="text.secondary">
                          Tidak ada transaksi.
                        </Typography>
                      ) : (
                        <TableContainer sx={{ maxHeight: 320, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                          <Table size="small" stickyHeader>
                            <TableHead>
                              <TableRow>
                                <TableCell>Tanggal</TableCell>
                                <TableCell>Transaksi</TableCell>
                                <TableCell>Dompet</TableCell>
                                <TableCell align="right">Nominal</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {breakdown.items.map((t) => (
                                <TableRow key={t.id} hover>
                                  <TableCell className="tabular-nums" sx={{ whiteSpace: 'nowrap', fontSize: 12.5, color: 'text.secondary' }}>
                                    {t.date}
                                  </TableCell>
                                  <TableCell>
                                    <Typography variant="body2" fontWeight={600} lineHeight={1.2}>
                                      {t.title}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                      {t.category} • {t.recorded_by}
                                    </Typography>
                                  </TableCell>
                                  <TableCell sx={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>
                                    {t.wallet_name}
                                  </TableCell>
                                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                    <Typography
                                      className="font-mono-num"
                                      variant="body2"
                                      fontWeight={700}
                                      color={isInc ? 'success.main' : 'error.main'}
                                    >
                                      {isInc ? '+' : '-'} {formatRupiah(t.amount)}
                                    </Typography>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </TableContainer>
                      )}
                    </Box>
                  </Stack>
                );
              })()}

              {/* 4. DETAIL SURPLUS BERSIH */}
              {activeDetail === 'surplus' && (
                <Stack spacing={2.5}>
                  {/* Rumus Perhitungan */}
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      border: '1px solid',
                      borderColor: 'divider',
                      bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#fcfcfd',
                    }}
                  >
                    <Typography variant="subtitle2" fontWeight={700} mb={1.5}>
                      Rumus Perhitungan Surplus ({periodLabel})
                    </Typography>
                    <Stack spacing={1}>
                      <Stack direction="row" justifyContent="space-between">
                        <Typography variant="body2" color="text.secondary">
                          Total Pemasukan ({incomeBreakdown.items.length} transaksi)
                        </Typography>
                        <Typography className="font-mono-num" variant="body2" fontWeight={700} color="success.main">
                          + {formatRupiah(stats.income)}
                        </Typography>
                      </Stack>
                      <Stack direction="row" justifyContent="space-between">
                        <Typography variant="body2" color="text.secondary">
                          Total Pengeluaran ({expenseBreakdown.items.length} transaksi)
                        </Typography>
                        <Typography className="font-mono-num" variant="body2" fontWeight={700} color="error.main">
                          - {formatRupiah(stats.expense)}
                        </Typography>
                      </Stack>
                      <Divider />
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography variant="body2" fontWeight={700}>
                          Surplus / Defisit Bersih
                        </Typography>
                        <Typography
                          className="font-mono-num"
                          variant="subtitle1"
                          fontWeight={800}
                          color={stats.surplus >= 0 ? 'secondary.main' : 'error.main'}
                        >
                          {formatRupiah(stats.surplus)}
                        </Typography>
                      </Stack>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography variant="caption" color="text.secondary">
                          Rasio Tabungan (Saving Rate = Surplus ÷ Pemasukan)
                        </Typography>
                        <Chip
                          size="small"
                          label={`${stats.savingRate}%`}
                          color={stats.savingRate >= 20 ? 'success' : 'warning'}
                          variant="outlined"
                          sx={{ fontWeight: 700 }}
                        />
                      </Stack>
                    </Stack>
                  </Box>

                  {/* Top 3 Pemasukan vs Top 3 Pengeluaran */}
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="subtitle2" fontWeight={700} mb={1} color="success.main">
                        Top 3 Sumber Pemasukan
                      </Typography>
                      <Stack spacing={1}>
                        {incomeBreakdown.categories.slice(0, 3).map((c) => (
                          <Stack
                            key={c.name}
                            direction="row"
                            justifyContent="space-between"
                            sx={{ p: 1.1, borderRadius: 1.5, bgcolor: 'action.hover' }}
                          >
                            <Typography variant="caption" fontWeight={600}>{c.name}</Typography>
                            <Typography className="font-mono-num" variant="caption" fontWeight={700} color="success.main">
                              {formatRupiah(c.total)}
                            </Typography>
                          </Stack>
                        ))}
                        {incomeBreakdown.categories.length === 0 && (
                          <Typography variant="caption" color="text.secondary">Belum ada data.</Typography>
                        )}
                      </Stack>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="subtitle2" fontWeight={700} mb={1} color="error.main">
                        Top 3 Pos Pengeluaran
                      </Typography>
                      <Stack spacing={1}>
                        {expenseBreakdown.categories.slice(0, 3).map((c) => (
                          <Stack
                            key={c.name}
                            direction="row"
                            justifyContent="space-between"
                            sx={{ p: 1.1, borderRadius: 1.5, bgcolor: 'action.hover' }}
                          >
                            <Typography variant="caption" fontWeight={600}>{c.name}</Typography>
                            <Typography className="font-mono-num" variant="caption" fontWeight={700} color="error.main">
                              {formatRupiah(c.total)}
                            </Typography>
                          </Stack>
                        ))}
                        {expenseBreakdown.categories.length === 0 && (
                          <Typography variant="caption" color="text.secondary">Belum ada data.</Typography>
                        )}
                      </Stack>
                    </Grid>
                  </Grid>

                  {/* Rekap Surplus Bulanan (khusus tampilan 1 Tahun Penuh) */}
                  {selectedMonth === 'ALL' && (
                    <Box>
                      <Typography variant="subtitle2" fontWeight={700} mb={1.2}>
                        Rincian Surplus per Bulan ({selectedYear})
                      </Typography>
                      <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                        <Table size="small">
                          <TableHead>
                            <TableRow>
                              <TableCell>Bulan</TableCell>
                              <TableCell align="right">Pemasukan</TableCell>
                              <TableCell align="right">Pengeluaran</TableCell>
                              <TableCell align="right">Surplus</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {monthlyChartData
                              .filter((m) => m.Pemasukan > 0 || m.Pengeluaran > 0)
                              .map((m) => (
                                <TableRow key={m.bulan} hover>
                                  <TableCell sx={{ fontWeight: 600, fontSize: 12.5 }}>{m.bulan}</TableCell>
                                  <TableCell align="right" className="font-mono-num" sx={{ fontSize: 12.5, color: 'success.main' }}>
                                    {formatRupiah(m.Pemasukan)}
                                  </TableCell>
                                  <TableCell align="right" className="font-mono-num" sx={{ fontSize: 12.5, color: 'error.main' }}>
                                    {formatRupiah(m.Pengeluaran)}
                                  </TableCell>
                                  <TableCell
                                    align="right"
                                    className="font-mono-num"
                                    sx={{
                                      fontSize: 12.5,
                                      fontWeight: 700,
                                      color: m.Surplus >= 0 ? 'secondary.main' : 'error.main',
                                    }}
                                  >
                                    {formatRupiah(m.Surplus)}
                                  </TableCell>
                                </TableRow>
                              ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Box>
                  )}
                </Stack>
              )}
            </DialogContent>

            <DialogActions sx={{ px: 3, py: 1.8, justifyContent: 'space-between' }}>
              {currentModal.actionLabel ? (
                <Button
                  size="small"
                  color="primary"
                  onClick={() => {
                    const targetTab = currentModal.actionTab;
                    setActiveDetail(null);
                    onNavigate(targetTab);
                  }}
                >
                  {currentModal.actionLabel}
                </Button>
              ) : (
                <Box />
              )}
              <Button variant="contained" size="small" onClick={() => setActiveDetail(null)}>
                Tutup
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Stack>
  );
}
