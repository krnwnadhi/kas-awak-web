import React, { useState, useMemo } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Stack,
  Grid,
  LinearProgress,
  Box,
  Chip,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  useTheme,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import { useFinance } from '../context/FinanceContext';
import { formatRupiah, EXPENSE_CATEGORIES } from '../utils/formatters';
import { getCategoryStyle } from '../utils/categoryColors';
import { StaggerItem } from './Motion';

const MONTHS_FULL = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export default function BudgetsView() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { transactions, budgets, updateBudget } = useFinance();

  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(String(now.getFullYear()));
  const [selectedMonth, setSelectedMonth] = useState(String(now.getMonth() + 1).padStart(2, '0'));
  const [editingCat, setEditingCat] = useState(null);
  const [editVal, setEditVal] = useState('');

  const availableYears = useMemo(() => {
    const yrs = new Set(transactions.map((t) => t.date?.slice(0, 4)).filter(Boolean));
    yrs.add(String(now.getFullYear()));
    return Array.from(yrs).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const monthPrefix = `${selectedYear}-${selectedMonth}`;

  const spentByCategory = useMemo(() => {
    const map = {};
    transactions
      .filter((t) => t.type === 'expense' && t.date?.startsWith(monthPrefix))
      .forEach((t) => {
        const cat = t.category || 'Lainnya';
        map[cat] = (map[cat] || 0) + (Number(t.amount) || 0);
      });
    return map;
  }, [transactions, monthPrefix]);

  const budgetRows = useMemo(() => {
    return EXPENSE_CATEGORIES.filter((c) => c !== 'Investasi & Aset').map((cat) => {
      const limit = Number(budgets[cat]) || 0;
      const spent = spentByCategory[cat] || 0;
      const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
      const status =
        limit === 0 ? 'default' : pct >= 100 ? 'error' : pct >= 75 ? 'warning' : 'success';
      return { category: cat, limit, spent, pct, status, remaining: limit - spent };
    });
  }, [budgets, spentByCategory]);

  const totalBudget = budgetRows.reduce((a, b) => a + b.limit, 0);
  const totalSpent = budgetRows.reduce((a, b) => a + b.spent, 0);
  const overallPct = totalBudget > 0 ? Math.min(100, Math.round((totalSpent / totalBudget) * 100)) : 0;

  const handleOpenEdit = (cat, currentLimit) => {
    setEditingCat(cat);
    setEditVal(String(currentLimit || ''));
  };

  const handleSaveBudget = () => {
    if (!editingCat) return;
    updateBudget(editingCat, Number(editVal) || 0);
    setEditingCat(null);
  };

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'flex-end' }}
        spacing={2}
      >
        <Box>
          <Typography variant="h5">Anggaran Bulanan</Typography>
          <Typography variant="body2" color="text.secondary">
            Pantau batas pengeluaran tiap kategori — Hijau (&lt;75%), Kuning (75–99%), Merah (&ge;100%).
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.2}>
          <FormControl size="small" sx={{ minWidth: 135 }}>
            <InputLabel>Bulan</InputLabel>
            <Select value={selectedMonth} label="Bulan" onChange={(e) => setSelectedMonth(e.target.value)}>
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
        </Stack>
      </Stack>

      {/* Ringkasan Total Anggaran */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} mb={1.5} spacing={1}>
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>
                TOTAL REALISASI ANGGARAN ({MONTHS_FULL[parseInt(selectedMonth, 10) - 1]} {selectedYear})
              </Typography>
              <Typography className="font-mono-num" variant="h5" mt={0.3}>
                {formatRupiah(totalSpent)}{' '}
                <Typography component="span" variant="body2" color="text.secondary">
                  / {formatRupiah(totalBudget)}
                </Typography>
              </Typography>
            </Box>
            <Chip
              label={`Terpakai ${overallPct}%`}
              color={overallPct >= 100 ? 'error' : overallPct >= 75 ? 'warning' : 'success'}
              variant="outlined"
            />
          </Stack>
          <LinearProgress
            variant="determinate"
            value={overallPct}
            color={overallPct >= 100 ? 'error' : overallPct >= 75 ? 'warning' : 'success'}
            sx={{ height: 8, borderRadius: 4 }}
          />
        </CardContent>
      </Card>

      {/* Grid Kategori */}
      <Grid container spacing={2}>
        {budgetRows.map((row, idx) => (
          <Grid size={{ xs: 12, md: 6 }} key={row.category}>
            <StaggerItem index={idx}>
              <Card>
                <CardContent sx={{ p: 2.3 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.2}>
                    <Chip
                      label={row.category}
                      size="small"
                      sx={getCategoryStyle(row.category, isDark)}
                    />
                    <Button
                      size="small"
                      color="inherit"
                      startIcon={<EditIcon sx={{ fontSize: 14 }} />}
                      onClick={() => handleOpenEdit(row.category, row.limit)}
                      sx={{ fontSize: 12 }}
                    >
                      Atur Batas
                    </Button>
                  </Stack>

                  <Stack direction="row" justifyContent="space-between" alignItems="baseline" mb={1}>
                    <Typography className="font-mono-num" variant="body1" fontWeight={700}>
                      {formatRupiah(row.spent)}
                    </Typography>
                    <Typography className="font-mono-num" variant="caption" color="text.secondary">
                      Batas: {row.limit > 0 ? formatRupiah(row.limit) : 'Belum diatur'}
                    </Typography>
                  </Stack>

                  <LinearProgress
                    variant="determinate"
                    value={Math.min(100, row.pct)}
                    color={row.status === 'default' ? 'primary' : row.status}
                    sx={{ height: 7, borderRadius: 4, mb: 1 }}
                  />

                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="caption" color={row.remaining < 0 ? 'error.main' : 'text.secondary'}>
                      {row.limit === 0
                        ? 'Klik "Atur Batas" untuk mengaktifkan target'
                        : row.remaining >= 0
                        ? `Sisa anggaran: ${formatRupiah(row.remaining)}`
                        : `Melebihi batas: ${formatRupiah(Math.abs(row.remaining))}`}
                    </Typography>
                    {row.limit > 0 && (
                      <Typography
                        className="tabular-nums"
                        variant="caption"
                        fontWeight={700}
                        color={`${row.status}.main`}
                      >
                        {row.pct}%
                      </Typography>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </StaggerItem>
          </Grid>
        ))}
      </Grid>

      <Dialog open={Boolean(editingCat)} onClose={() => setEditingCat(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Atur Batas Bulanan</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Kategori: <strong>{editingCat}</strong>
          </Typography>
          <TextField
            autoFocus
            fullWidth
            size="small"
            type="number"
            label="Batas Maksimal per Bulan (Rp)"
            value={editVal}
            onChange={(e) => setEditVal(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setEditingCat(null)} color="inherit">Batal</Button>
          <Button variant="contained" onClick={handleSaveBudget}>Simpan</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
