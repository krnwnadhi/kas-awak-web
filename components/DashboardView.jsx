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

const PIE_COLORS = ['#0f766e', '#2563eb', '#ea580c', '#7c3aed', '#16a34a', '#dc2626', '#ca8a04', '#0891b2'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];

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
      .slice(0, 7);
  }, [yearTx]);

  const tooltipStyle = {
    backgroundColor: theme.palette.background.paper,
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 10,
    color: theme.palette.text.primary,
  };

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        spacing={2}
      >
        <Box>
          <Typography variant="h5">Halo, {currentUser?.name?.split(' ')[0]} 👋</Typography>
          <Typography variant="body2" color="text.secondary">
            Ringkasan arus kas & posisi dompet Rumah Tangga AWAK
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Tahun</InputLabel>
            <Select
              value={selectedYear}
              label="Tahun"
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
              startIcon={<UploadFileIcon />}
              onClick={() => onNavigate('import-export')}
            >
              Upload Excel
            </Button>
          )}
        </Stack>
      </Stack>

      {/* KPI Cards (MUI v9 Grid size prop) */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card
            sx={{
              bgcolor: isDark ? '#0f766e' : 'primary.main',
              color: '#fff',
              border: 'none',
            }}
          >
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography variant="body2" sx={{ opacity: 0.9 }}>
                  Total Saldo Dompet
                </Typography>
                <AccountBalanceIcon />
              </Stack>
              <Typography variant="h5">{formatRupiah(totalWalletBalance)}</Typography>
              {currentUser?.role === 'admin' && (
                <Typography variant="caption" sx={{ opacity: 0.85 }}>
                  + Aset/Investasi Aktif: {formatShortRupiah(totalActiveInvestments)}
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography variant="body2" color="text.secondary">
                  Pemasukan ({selectedYear})
                </Typography>
                <ArrowUpwardIcon color="success" />
              </Stack>
              <Typography variant="h5" color="success.main">
                {formatRupiah(stats.income)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {yearTx.filter((t) => t.type === 'income').length} transaksi masuk
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography variant="body2" color="text.secondary">
                  Pengeluaran ({selectedYear})
                </Typography>
                <ArrowDownwardIcon color="error" />
              </Stack>
              <Typography variant="h5" color="error.main">
                {formatRupiah(stats.expense)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {yearTx.filter((t) => t.type === 'expense').length} transaksi keluar
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography variant="body2" color="text.secondary">
                  Surplus / Tabungan
                </Typography>
                <SavingsIcon color="secondary" />
              </Stack>
              <Typography variant="h5" color={stats.surplus >= 0 ? 'secondary.main' : 'error.main'}>
                {formatRupiah(stats.surplus)}
              </Typography>
              <Chip
                size="small"
                label={`Saving Rate: ${stats.savingRate}%`}
                color={stats.savingRate >= 20 ? 'success' : 'warning'}
                sx={{ mt: 0.5, height: 20, fontSize: 11 }}
              />
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Saldo per Dompet */}
      <Card>
        <CardContent>
          <Typography variant="h6" mb={2}>
            Posisi Saldo per Dompet
          </Typography>
          <Grid container spacing={1.5}>
            {wallets.map((w) => (
              <Grid size={{ xs: 6, sm: 4, md: 3, lg: 2.4 }} key={w.id}>
                <Box
                  sx={{
                    p: 1.8,
                    borderRadius: 2.5,
                    border: '1px solid',
                    borderColor: 'divider',
                    borderTop: `4px solid ${w.color || '#0f766e'}`,
                    bgcolor: 'action.hover',
                  }}
                >
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    {w.owner} • {w.type.toUpperCase()}
                  </Typography>
                  <Typography variant="subtitle2" fontWeight={800} noWrap>
                    {w.name}
                  </Typography>
                  <Typography variant="body1" fontWeight={700} color="primary.main" mt={0.5}>
                    {formatRupiah(w.currentBalance)}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>

      {/* Grafik Arus Kas & Kategori */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" mb={2}>
                Arus Kas Bulanan ({selectedYear})
              </Typography>
              <Box sx={{ width: '100%', height: 300 }}>
                <ResponsiveContainer>
                  <BarChart data={monthlyChartData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={isDark ? 'rgba(148,163,184,0.18)' : '#e2e8f0'}
                    />
                    <XAxis dataKey="bulan" stroke={theme.palette.text.secondary} />
                    <YAxis
                      tickFormatter={(v) => formatShortRupiah(v)}
                      width={75}
                      stroke={theme.palette.text.secondary}
                    />
                    <Tooltip contentStyle={tooltipStyle} formatter={(val) => formatRupiah(val)} />
                    <Legend />
                    <Bar dataKey="Pemasukan" fill={theme.palette.success.main} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Pengeluaran" fill={theme.palette.error.main} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" mb={2}>
                Proporsi Pengeluaran ({selectedYear})
              </Typography>
              {categoryPieData.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  Belum ada data pengeluaran pada tahun {selectedYear}.
                </Typography>
              ) : (
                <Box sx={{ width: '100%', height: 300 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={categoryPieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="45%"
                        outerRadius={85}
                        innerRadius={45}
                      >
                        {categoryPieData.map((_, idx) => (
                          <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} formatter={(val) => formatRupiah(val)} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Transaksi Terbaru */}
      <Card>
        <CardContent>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
            <Typography variant="h6">Transaksi Terbaru</Typography>
            <Button size="small" onClick={() => onNavigate('transactions')}>
              Lihat Semua →
            </Button>
          </Stack>
          <Divider sx={{ mb: 1 }} />
          <Stack divider={<Divider />} spacing={1}>
            {transactions.slice(0, 6).map((t) => (
              <Stack
                key={t.id}
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                py={0.5}
              >
                <Box>
                  <Typography variant="body2" fontWeight={700}>
                    {t.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {t.date} • {t.wallet_name}
                    {t.to_wallet_name ? ` → ${t.to_wallet_name}` : ''} • {t.category} • Oleh:{' '}
                    {t.recorded_by}
                  </Typography>
                </Box>
                <Typography
                  variant="body2"
                  fontWeight={800}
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
    </Stack>
  );
}
