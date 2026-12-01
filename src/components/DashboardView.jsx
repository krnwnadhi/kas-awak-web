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
  useTheme,
} from '@mui/material';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import SavingsIcon from '@mui/icons-material/Savings';
import UploadFileIcon from '@mui/icons-material/UploadFile';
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
import { StaggerItem } from './Motion';

// Palet grafik yang harmonis & terukur (bukan warna pelangi mencolok)
const PIE_COLORS = ['#0d9488', '#3b82f6', '#6366f1', '#f59e0b', '#10b981', '#64748b', '#ec4899'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];

function KpiCard({ label, value, subtext, icon, accentColor, badge, index }) {
  return (
    <StaggerItem index={index}>
      <Card
        sx={{
          height: '100%',
          '&:hover': { transform: 'translateY(-2px)' },
        }}
      >
        <CardContent sx={{ p: 2.4 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
            <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ letterSpacing: '0.02em' }}>
              {label}
            </Typography>
            <Box
              sx={{
                width: 30,
                height: 30,
                borderRadius: 1.8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: 'action.hover',
                color: accentColor || 'text.secondary',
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
            {badge}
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

  const yearTx = useMemo(
    () => transactions.filter((t) => t.date?.startsWith(selectedYear)),
    [transactions, selectedYear]
  );

  const stats = useMemo(() => {
    let income = 0;
    let expense = 0;
    yearTx.forEach((t) => {
      if (t.type === 'income') income += Number(t.amount) || 0;
      if (t.type === 'expense') expense += Number(t.amount) || 0;
    });
    const surplus = income - expense;
    const savingRate = income > 0 ? Math.round((surplus / income) * 100) : 0;
    return { income, expense, surplus, savingRate };
  }, [yearTx]);

  const totalWalletBalance = useMemo(
    () => wallets.reduce((acc, w) => acc + (Number(w.currentBalance) || 0), 0),
    [wallets]
  );

  const totalActiveInvestments = useMemo(
    () =>
      investments
        .filter((i) => i.status !== 'Lunas')
        .reduce((acc, i) => acc + (Number(i.remaining_principal) || 0), 0),
    [investments]
  );

  const monthlyChartData = useMemo(() => {
    const arr = MONTHS_SHORT.map((name, idx) => ({
      bulan: name,
      monthNum: idx + 1,
      Pemasukan: 0,
      Pengeluaran: 0,
    }));
    yearTx.forEach((t) => {
      const m = parseInt(t.date?.slice(5, 7), 10);
      if (m >= 1 && m <= 12) {
        if (t.type === 'income') arr[m - 1].Pemasukan += Number(t.amount) || 0;
        if (t.type === 'expense') arr[m - 1].Pengeluaran += Number(t.amount) || 0;
      }
    });
    return arr;
  }, [yearTx]);

  const categoryPieData = useMemo(() => {
    const map = {};
    yearTx
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        const cat = t.category || 'Lainnya';
        map[cat] = (map[cat] || 0) + (Number(t.amount) || 0);
      });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [yearTx]);

  const tooltipStyle = {
    backgroundColor: theme.palette.background.paper,
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 10,
    fontSize: 12.5,
    boxShadow: isDark ? '0 10px 25px rgba(0,0,0,0.5)' : '0 10px 25px rgba(0,0,0,0.08)',
  };

  return (
    <Stack spacing={3}>
      {/* Header Ringkas */}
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
            Selamat datang kembali, {currentUser?.name?.split(' ')[0]}. Berikut posisi kas periode {selectedYear}.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.2} alignItems="center">
          <FormControl size="small" sx={{ minWidth: 112 }}>
            <InputLabel>Periode</InputLabel>
            <Select
              value={selectedYear}
              label="Periode"
              onChange={(e) => setSelectedYear(e.target.value)}
            >
              {availableYears.map((y) => (
                <MenuItem key={y} value={y}>
                  {y}
                </MenuItem>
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
              Import Excel
            </Button>
          )}
        </Stack>
      </Stack>

      {/* KPI Grid (Minimalist & Balanced) */}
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
            icon={<AccountBalanceIcon sx={{ fontSize: 17 }} />}
            accentColor="text.primary"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            index={1}
            label={`PEMASUKAN (${selectedYear})`}
            value={formatRupiah(stats.income)}
            subtext={`${yearTx.filter((t) => t.type === 'income').length} transaksi masuk`}
            icon={<ArrowUpwardIcon sx={{ fontSize: 17 }} />}
            accentColor="success.main"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            index={2}
            label={`PENGELUARAN (${selectedYear})`}
            value={formatRupiah(stats.expense)}
            subtext={`${yearTx.filter((t) => t.type === 'expense').length} transaksi keluar`}
            icon={<ArrowDownwardIcon sx={{ fontSize: 17 }} />}
            accentColor="error.main"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            index={3}
            label="SURPLUS BERSIH"
            value={formatRupiah(stats.surplus)}
            subtext="Rasio tabungan"
            icon={<SavingsIcon sx={{ fontSize: 17 }} />}
            accentColor={stats.surplus >= 0 ? 'secondary.main' : 'error.main'}
            badge={
              <Chip
                size="small"
                label={`${stats.savingRate}%`}
                color={stats.savingRate >= 20 ? 'success' : 'warning'}
                variant="outlined"
                sx={{ height: 20, fontSize: 11, fontWeight: 700 }}
              />
            }
          />
        </Grid>
      </Grid>

      {/* Posisi Saldo per Dompet (Clean Hairline Tiles + Tiny Indicator Dot) */}
      <StaggerItem index={4}>
        <Card>
          <CardContent sx={{ p: 2.5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6">Dompet & Rekening</Typography>
              <Typography variant="caption" color="text.secondary">
                {wallets.length} akun tercatat
              </Typography>
            </Stack>
            <Grid container spacing={1.5}>
              {wallets.map((w) => (
                <Grid size={{ xs: 6, sm: 4, md: 3, lg: 2.4 }} key={w.id}>
                  <Box
                    sx={{
                      p: 1.75,
                      borderRadius: 2.2,
                      border: '1px solid',
                      borderColor: 'divider',
                      bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#fcfcfd',
                      transition: 'border-color 160ms ease, transform 160ms ease',
                      '&:hover': {
                        borderColor: isDark ? 'rgba(255,255,255,0.2)' : '#a1a1aa',
                        transform: 'translateY(-1px)',
                      },
                    }}
                  >
                    <Stack direction="row" alignItems="center" spacing={0.8} mb={0.5}>
                      <Box
                        sx={{
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          bgcolor: w.color || '#0d9488',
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
                        stroke={isDark ? 'rgba(255,255,255,0.07)' : '#f4f4f5'}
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
                        cursor={{ fill: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)' }}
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
                        fill={isDark ? '#52525b' : '#27272a'}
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
                  Proporsi Pengeluaran
                </Typography>
                {categoryPieData.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    Belum ada data pengeluaran pada tahun {selectedYear}.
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

      {/* Transaksi Terbaru */}
      <StaggerItem index={7}>
        <Card>
          <CardContent sx={{ p: 2.5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
              <Typography variant="h6">Aktivitas Terbaru</Typography>
              <Button size="small" color="inherit" onClick={() => onNavigate('transactions')}>
                Lihat semua →
              </Button>
            </Stack>
            <Divider />
            <Stack divider={<Divider />}>
              {transactions.slice(0, 6).map((t) => (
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
                    <Typography variant="body2" fontWeight={600} noWrap>
                      {t.title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" noWrap display="block">
                      {t.date} • {t.wallet_name}
                      {t.to_wallet_name ? ` → ${t.to_wallet_name}` : ''} • {t.category} • {t.recorded_by}
                    </Typography>
                  </Box>
                  <Typography
                    className="font-mono-num"
                    variant="body2"
                    fontWeight={600}
                    sx={{ whiteSpace: 'nowrap' }}
                    color={
                      t.type === 'income'
                        ? 'success.main'
                        : t.type === 'expense'
                        ? 'text.primary'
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
    </Stack>
  );
}
