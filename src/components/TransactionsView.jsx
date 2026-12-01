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
  Snackbar,
  Alert,
  Box,
  Tooltip,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import UndoIcon from '@mui/icons-material/Undo';
import { useFinance } from '../context/FinanceContext';
import { formatRupiah, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../utils/formatters';
import ConfirmDeleteDialog from './ConfirmDeleteDialog';

export default function TransactionsView() {
  const {
    transactions,
    wallets,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    restoreTransaction,
  } = useFinance();

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterWallet, setFilterWallet] = useState('all');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(15);

  // Dialog Tambah / Edit Transaksi (1 dialog reusable)
  const [openForm, setOpenForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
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

  // Konfirmasi Hapus + Undo + Notifikasi Sukses
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [lastDeleted, setLastDeleted] = useState(null);
  const [undoOpen, setUndoOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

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

  const handleOpenAdd = () => {
    setEditingId(null);
    setForm({
      date: new Date().toISOString().slice(0, 10),
      title: '',
      type: 'expense',
      category: 'Makan & Jajan',
      wallet_name: wallets[0]?.name || 'BSI AWAK',
      to_wallet_name: 'OVO',
      amount: '',
      notes: '',
    });
    setOpenForm(true);
  };

  const handleOpenEdit = (tx) => {
    setEditingId(tx.id);
    setForm({
      date: tx.date || new Date().toISOString().slice(0, 10),
      title: tx.title || '',
      type: tx.type || 'expense',
      category: tx.category || (tx.type === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]),
      wallet_name: tx.wallet_name || wallets[0]?.name || 'BSI AWAK',
      to_wallet_name: tx.to_wallet_name || 'OVO',
      amount: String(tx.amount ?? ''),
      notes: tx.notes || '',
    });
    setOpenForm(true);
  };

  const handleSave = async () => {
    if (!form.title || !form.amount) return;
    const payload = {
      ...form,
      amount: Number(form.amount),
      category: form.type === 'transfer' ? 'Mutasi Dompet' : form.category,
      to_wallet_name: form.type === 'transfer' ? form.to_wallet_name : null,
    };

    if (editingId) {
      await updateTransaction(editingId, payload);
      setStatusMsg(`Transaksi "${payload.title}" berhasil diperbarui.`);
    } else {
      await addTransaction(payload);
      setStatusMsg(`Transaksi "${payload.title}" berhasil ditambahkan.`);
    }
    setOpenForm(false);
    setEditingId(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const removed = await deleteTransaction(deleteTarget.id);
    setLastDeleted(removed || deleteTarget);
    setDeleteTarget(null);
    setUndoOpen(true);
  };

  const handleUndo = async () => {
    if (!lastDeleted) return;
    await restoreTransaction(lastDeleted);
    setUndoOpen(false);
    setLastDeleted(null);
  };

  // Pastikan dompet pada data lama tetap muncul di dropdown meskipun tidak ada di daftar default
  const walletOptions = useMemo(() => {
    const names = new Set(wallets.map((w) => w.name));
    if (form.wallet_name) names.add(form.wallet_name);
    if (form.to_wallet_name) names.add(form.to_wallet_name);
    return Array.from(names);
  }, [wallets, form.wallet_name, form.to_wallet_name]);

  const categoryOptions = useMemo(() => {
    const base = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (form.category && !base.includes(form.category) && form.type !== 'transfer') {
      return [form.category, ...base];
    }
    return base;
  }, [form.type, form.category]);

  return (
    <Stack spacing={2.5}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        spacing={2}
      >
        <Box>
          <Typography variant="h5">Buku Kas & Transaksi</Typography>
          <Typography variant="body2" color="text.secondary">
            {filtered.length.toLocaleString('id-ID')} transaksi ditemukan
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon fontSize="small" />} onClick={handleOpenAdd}>
          Catat Transaksi
        </Button>
      </Stack>

      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Grid container spacing={1.5} mb={2.5}>
            <Grid size={{ xs: 12, sm: 5 }}>
              <TextField
                fullWidth
                size="small"
                label="Cari transaksi, kategori, atau catatan..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 3.5 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Jenis</InputLabel>
                <Select
                  value={filterType}
                  label="Jenis"
                  onChange={(e) => {
                    setFilterType(e.target.value);
                    setPage(0);
                  }}
                >
                  <MenuItem value="all">Semua Jenis</MenuItem>
                  <MenuItem value="income">Pemasukan</MenuItem>
                  <MenuItem value="expense">Pengeluaran</MenuItem>
                  <MenuItem value="transfer">Mutasi / Top Up</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 6, sm: 3.5 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Dompet</InputLabel>
                <Select
                  value={filterWallet}
                  label="Dompet"
                  onChange={(e) => {
                    setFilterWallet(e.target.value);
                    setPage(0);
                  }}
                >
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
                <TableRow>
                  <TableCell>Tanggal</TableCell>
                  <TableCell>Transaksi</TableCell>
                  <TableCell>Kategori</TableCell>
                  <TableCell>Dompet</TableCell>
                  <TableCell>Pencatat</TableCell>
                  <TableCell align="right">Nominal</TableCell>
                  <TableCell align="center">Aksi</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((t) => (
                    <TableRow key={t.id} hover>
                      <TableCell
                        className="tabular-nums"
                        sx={{ whiteSpace: 'nowrap', color: 'text.secondary', fontSize: 13 }}
                      >
                        {t.date}
                      </TableCell>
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
                        <Chip label={t.category} size="small" variant="outlined" sx={{ fontSize: 11.5 }} />
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap', fontSize: 13 }}>
                        {t.wallet_name}
                        {t.to_wallet_name ? ` → ${t.to_wallet_name}` : ''}
                      </TableCell>
                      <TableCell sx={{ color: 'text.secondary', fontSize: 13 }}>
                        {t.recorded_by}
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Typography
                          className="font-mono-num"
                          variant="body2"
                          fontWeight={600}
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
                      </TableCell>
                      <TableCell align="center" sx={{ whiteSpace: 'nowrap' }}>
                        <Tooltip title="Edit transaksi">
                          <IconButton
                            size="small"
                            color="inherit"
                            onClick={() => handleOpenEdit(t)}
                            sx={{ opacity: 0.72, '&:hover': { opacity: 1 } }}
                          >
                            <EditIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Hapus transaksi">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => setDeleteTarget(t)}
                            sx={{ opacity: 0.72, '&:hover': { opacity: 1 } }}
                          >
                            <DeleteIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        </Tooltip>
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

      {/* Dialog Tambah / Edit Transaksi */}
      <Dialog open={openForm} onClose={() => setOpenForm(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingId ? 'Edit Transaksi' : 'Catat Transaksi Baru'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <ToggleButtonGroup
              exclusive
              fullWidth
              size="small"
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
              <ToggleButton value="expense">Pengeluaran</ToggleButton>
              <ToggleButton value="income">Pemasukan</ToggleButton>
              <ToggleButton value="transfer">Mutasi / Top Up</ToggleButton>
            </ToggleButtonGroup>

            <TextField
              label="Tanggal"
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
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
              <InputLabel>
                {form.type === 'transfer' ? 'Dari Dompet' : 'Dompet / Rekening'}
              </InputLabel>
              <Select
                value={form.wallet_name}
                label={form.type === 'transfer' ? 'Dari Dompet' : 'Dompet / Rekening'}
                onChange={(e) => setForm({ ...form, wallet_name: e.target.value })}
              >
                {walletOptions.map((name) => (
                  <MenuItem key={name} value={name}>
                    {name}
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
                  {walletOptions.map((name) => (
                    <MenuItem key={name} value={name}>
                      {name}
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
                  {categoryOptions.map((c) => (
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
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpenForm(false)} color="inherit">
            Batal
          </Button>
          <Button variant="contained" onClick={handleSave}>
            {editingId ? 'Simpan Perubahan' : 'Simpan'}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title="Hapus Transaksi?"
        itemLabel={deleteTarget?.title}
        itemDetail={
          deleteTarget
            ? `${deleteTarget.date} • ${deleteTarget.wallet_name} • ${formatRupiah(deleteTarget.amount)}`
            : ''
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Notifikasi Undo Hapus */}
      <Snackbar
        open={undoOpen}
        autoHideDuration={7000}
        onClose={() => setUndoOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity="info"
          variant="filled"
          onClose={() => setUndoOpen(false)}
          action={
            <Button
              color="inherit"
              size="small"
              startIcon={<UndoIcon />}
              onClick={handleUndo}
              sx={{ fontWeight: 700 }}
            >
              UNDO
            </Button>
          }
        >
          Transaksi &ldquo;{lastDeleted?.title}&rdquo; dihapus.
        </Alert>
      </Snackbar>

      {/* Notifikasi Sukses Tambah/Edit */}
      <Snackbar
        open={Boolean(statusMsg)}
        autoHideDuration={3500}
        onClose={() => setStatusMsg('')}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity="success" variant="filled" onClose={() => setStatusMsg('')}>
          {statusMsg}
        </Alert>
      </Snackbar>
    </Stack>
  );
}
