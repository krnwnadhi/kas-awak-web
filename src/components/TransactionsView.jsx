import React, { useState, useMemo } from 'react';
import {
  Card,
  CardContent,
  Stack,
  Typography,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  ToggleButtonGroup,
  ToggleButton,
  Grid,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import { useFinance } from '../context/FinanceContext';
import { formatRupiah, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../utils/formatters';

export default function TransactionsView() {
  const { transactions, wallets, addTransaction, deleteTransaction } = useFinance();
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterWallet, setFilterWallet] = useState('all');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(15);

  const [openAdd, setOpenAdd] = useState(false);
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    title: '',
    type: 'expense',
    category: 'Makan & Jajan',
    wallet_name: wallets[0]?.name || 'BSI AWAK',
    to_wallet_name: 'OVO',
    amount: '',
    notes: '',
  });

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (filterType !== 'all' && t.type !== filterType) return false;
      if (filterWallet !== 'all' && t.wallet_name !== filterWallet) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          t.title?.toLowerCase().includes(q) ||
          t.category?.toLowerCase().includes(q) ||
          t.notes?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [transactions, search, filterType, filterWallet]);

  const handleSave = async () => {
    if (!form.title || !form.amount) return;
    await addTransaction({
      ...form,
      amount: Number(form.amount),
      category: form.type === 'transfer' ? 'Mutasi Dompet' : form.category,
      to_wallet_name: form.type === 'transfer' ? form.to_wallet_name : null,
    });
    setOpenAdd(false);
    setForm({ ...form, title: '', amount: '', notes: '' });
  };

  return (
    <Stack spacing={2.5}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={2}>
        <Typography variant="h5">Buku Kas & Riwayat Transaksi</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpenAdd(true)}>
          Catat Transaksi Baru
        </Button>
      </Stack>

      <Card>
        <CardContent>
          <Grid container spacing={1.5} mb={2}>
            <Grid item xs={12} sm={5}>
              <TextField
                fullWidth
                size="small"
                label="Cari transaksi / kategori / catatan..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
              />
            </Grid>
            <Grid item xs={6} sm={3.5}>
              <FormControl fullWidth size="small">
                <InputLabel>Jenis</InputLabel>
                <Select value={filterType} label="Jenis" onChange={(e) => setFilterType(e.target.value)}>
                  <MenuItem value="all">Semua Jenis</MenuItem>
                  <MenuItem value="income">Pemasukan</MenuItem>
                  <MenuItem value="expense">Pengeluaran</MenuItem>
                  <MenuItem value="transfer">Mutasi / Top Up</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6} sm={3.5}>
              <FormControl fullWidth size="small">
                <InputLabel>Dompet</InputLabel>
                <Select value={filterWallet} label="Dompet" onChange={(e) => setFilterWallet(e.target.value)}>
                  <MenuItem value="all">Semua Dompet</MenuItem>
                  {wallets.map((w) => (
                    <MenuItem key={w.id} value={w.name}>
                      {w.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#f8fafc' }}>
                  <TableCell><strong>Tanggal</strong></TableCell>
                  <TableCell><strong>Transaksi</strong></TableCell>
                  <TableCell><strong>Kategori</strong></TableCell>
                  <TableCell><strong>Dompet</strong></TableCell>
                  <TableCell><strong>Pencatat</strong></TableCell>
                  <TableCell align="right"><strong>Nominal</strong></TableCell>
                  <TableCell align="center"><strong>Aksi</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((t) => (
                    <TableRow key={t.id} hover>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{t.date}</TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {t.title}
                        </Typography>
                        {t.notes && (
                          <Typography variant="caption" color="text.secondary">
                            {t.notes}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Chip label={t.category} size="small" variant="outlined" />
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        {t.wallet_name}
                        {t.to_wallet_name ? ` → ${t.to_wallet_name}` : ''}
                      </TableCell>
                      <TableCell>{t.recorded_by}</TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Typography
                          variant="body2"
                          fontWeight={700}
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
                      </TableCell>
                      <TableCell align="center">
                        <IconButton size="small" color="error" onClick={() => deleteTransaction(t.id)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </TableContainer>

          <TablePagination
            component="div"
            count={filtered.length}
            page={page}
            onPageChange={(_, p) => setPage(p)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[15, 30, 50, 100]}
          />
        </CardContent>
      </Card>

      {/* Dialog Tambah Transaksi */}
      <Dialog open={openAdd} onClose={() => setOpenAdd(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Catat Transaksi Baru</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <ToggleButtonGroup
              exclusive
              fullWidth
              value={form.type}
              onChange={(_, val) => {
                if (!val) return;
                setForm({
                  ...form,
                  type: val,
                  category: val === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0],
                });
              }}
            >
              <ToggleButton value="expense" color="error">Pengeluaran</ToggleButton>
              <ToggleButton value="income" color="success">Pemasukan</ToggleButton>
              <ToggleButton value="transfer" color="secondary">Mutasi / Top Up</ToggleButton>
            </ToggleButtonGroup>

            <TextField
              label="Tanggal"
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              InputLabelProps={{ shrink: true }}
              fullWidth
              size="small"
            />
            <TextField
              label="Nama Transaksi"
              placeholder="Contoh: Susu Arkana, Gaji ASN, Top Up OVO"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              fullWidth
              size="small"
              required
            />
            <TextField
              label="Nominal (Rp)"
              type="number"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              fullWidth
              size="small"
              required
            />

            <FormControl fullWidth size="small">
              <InputLabel>{form.type === 'transfer' ? 'Dari Dompet' : 'Dompet / Rekening'}</InputLabel>
              <Select
                value={form.wallet_name}
                label={form.type === 'transfer' ? 'Dari Dompet' : 'Dompet / Rekening'}
                onChange={(e) => setForm({ ...form, wallet_name: e.target.value })}
              >
                {wallets.map((w) => (
                  <MenuItem key={w.id} value={w.name}>
                    {w.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {form.type === 'transfer' ? (
              <FormControl fullWidth size="small">
                <InputLabel>Ke Dompet Tujuan</InputLabel>
                <Select
                  value={form.to_wallet_name}
                  label="Ke Dompet Tujuan"
                  onChange={(e) => setForm({ ...form, to_wallet_name: e.target.value })}
                >
                  {wallets.map((w) => (
                    <MenuItem key={w.id} value={w.name}>
                      {w.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            ) : (
              <FormControl fullWidth size="small">
                <InputLabel>Kategori</InputLabel>
                <Select
                  value={form.category}
                  label="Kategori"
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {(form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                    <MenuItem key={c} value={c}>
                      {c}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}

            <TextField
              label="Catatan Tambahan (Opsional)"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              fullWidth
              size="small"
              multiline
              rows={2}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenAdd(false)}>Batal</Button>
          <Button variant="contained" onClick={handleSave}>
            Simpan Transaksi
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
