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
  TableSortLabel,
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
  Switch,
  FormControlLabel,
  useTheme,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import UndoIcon from '@mui/icons-material/Undo';
import BoltIcon from '@mui/icons-material/Bolt';
import ReplayIcon from '@mui/icons-material/Replay';
import { useFinance } from '../context/FinanceContext';
import { formatRupiah, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../utils/formatters';
import { getCategoryStyle } from '../utils/categoryColors';
import ConfirmDeleteDialog from './ConfirmDeleteDialog';

const INITIAL_COL_FILTERS = {
  date: '',
  title: '',
  category: 'all',
  wallet: 'all',
  recordedBy: 'all',
  minAmount: '',
  maxAmount: '',
};

export default function TransactionsView() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const {
    transactions,
    wallets,
    templates,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    restoreTransaction,
  } = useFinance();

  // Filter global & jenis
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');

  // Filter per kolom tabel
  const [colFilters, setColFilters] = useState(INITIAL_COL_FILTERS);

  // Sorting kolom
  const [orderBy, setOrderBy] = useState('date');
  const [order, setOrder] = useState('desc');

  // Pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(15);

  // Form Tambah / Edit + Split Payment
  const [openForm, setOpenForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [useSplit, setUseSplit] = useState(false);
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    title: '',
    type: 'expense',
    category: 'Makan & Jajan',
    wallet_name: wallets[0]?.name || 'BSI AWAK',
    to_wallet_name: 'OVO',
    amount: '',
    wallet_name_2: 'Tunai',
    amount_2: '',
    notes: '',
  });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [lastDeleted, setLastDeleted] = useState(null);
  const [undoOpen, setUndoOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Opsi unik dinamis untuk dropdown filter kolom
  const uniqueCategories = useMemo(() => {
    const set = new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES, 'Mutasi Dompet']);
    transactions.forEach((t) => {
      if (t.category) set.add(t.category);
    });
    return Array.from(set).sort();
  }, [transactions]);

  const uniqueWallets = useMemo(() => {
    const set = new Set(wallets.map((w) => w.name));
    transactions.forEach((t) => {
      if (t.wallet_name) set.add(t.wallet_name);
      if (t.to_wallet_name) set.add(t.to_wallet_name);
    });
    return Array.from(set).sort();
  }, [wallets, transactions]);

  const uniqueRecorders = useMemo(() => {
    const set = new Set();
    transactions.forEach((t) => {
      if (t.recorded_by) set.add(t.recorded_by);
    });
    return Array.from(set).sort();
  }, [transactions]);

  const updateColFilter = (key, value) => {
    setColFilters((prev) => ({ ...prev, [key]: value }));
    setPage(0);
  };

  const hasActiveFilter = useMemo(() => {
    return (
      search.trim() !== '' ||
      filterType !== 'all' ||
      colFilters.date.trim() !== '' ||
      colFilters.title.trim() !== '' ||
      colFilters.category !== 'all' ||
      colFilters.wallet !== 'all' ||
      colFilters.recordedBy !== 'all' ||
      colFilters.minAmount !== '' ||
      colFilters.maxAmount !== ''
    );
  }, [search, filterType, colFilters]);

  const handleResetFilters = () => {
    setSearch('');
    setFilterType('all');
    setColFilters(INITIAL_COL_FILTERS);
    setPage(0);
  };

  const handleRequestSort = (property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  // Proses Filter + Sorting
  const filtered = useMemo(() => {
    const minAmt = colFilters.minAmount !== '' ? Number(colFilters.minAmount) : null;
    const maxAmt = colFilters.maxAmount !== '' ? Number(colFilters.maxAmount) : null;
    const qGlobal = search.trim().toLowerCase();
    const qDate = colFilters.date.trim().toLowerCase();
    const qTitle = colFilters.title.trim().toLowerCase();

    const rows = transactions.filter((t) => {
      if (filterType !== 'all' && t.type !== filterType) return false;

      if (qGlobal) {
        const hit =
          t.title?.toLowerCase().includes(qGlobal) ||
          t.category?.toLowerCase().includes(qGlobal) ||
          t.notes?.toLowerCase().includes(qGlobal) ||
          t.wallet_name?.toLowerCase().includes(qGlobal) ||
          t.date?.toLowerCase().includes(qGlobal);
        if (!hit) return false;
      }

      if (qDate && !(t.date || '').toLowerCase().includes(qDate)) return false;

      if (qTitle) {
        const hitTitle =
          (t.title || '').toLowerCase().includes(qTitle) ||
          (t.notes || '').toLowerCase().includes(qTitle);
        if (!hitTitle) return false;
      }

      if (colFilters.category !== 'all' && t.category !== colFilters.category) return false;

      if (
        colFilters.wallet !== 'all' &&
        t.wallet_name !== colFilters.wallet &&
        t.to_wallet_name !== colFilters.wallet
      ) {
        return false;
      }

      if (colFilters.recordedBy !== 'all' && t.recorded_by !== colFilters.recordedBy) return false;

      const amt = Number(t.amount) || 0;
      if (minAmt !== null && amt < minAmt) return false;
      if (maxAmt !== null && amt > maxAmt) return false;

      return true;
    });

    // Sorting
    rows.sort((a, b) => {
      let cmp = 0;
      if (orderBy === 'amount') {
        cmp = (Number(a.amount) || 0) - (Number(b.amount) || 0);
      } else if (orderBy === 'date') {
        cmp = (a.date || '').localeCompare(b.date || '');
      } else if (orderBy === 'title') {
        cmp = (a.title || '').localeCompare(b.title || '');
      } else if (orderBy === 'category') {
        cmp = (a.category || '').localeCompare(b.category || '');
      } else if (orderBy === 'wallet_name') {
        cmp = (a.wallet_name || '').localeCompare(b.wallet_name || '');
      } else if (orderBy === 'recorded_by') {
        cmp = (a.recorded_by || '').localeCompare(b.recorded_by || '');
      }
      return order === 'asc' ? cmp : -cmp;
    });

    return rows;
  }, [transactions, search, filterType, colFilters, orderBy, order]);

  // Ringkasan total otomatis dari hasil filter
  const filteredSummary = useMemo(() => {
    let income = 0;
    let expense = 0;
    filtered.forEach((t) => {
      if (t.type === 'income') income += Number(t.amount) || 0;
      if (t.type === 'expense') expense += Number(t.amount) || 0;
    });
    return { income, expense, net: income - expense };
  }, [filtered]);

  const handleOpenAdd = (prefill = null) => {
    setEditingId(null);
    setUseSplit(false);
    setForm({
      date: new Date().toISOString().slice(0, 10),
      title: prefill?.title || '',
      type: prefill?.type || 'expense',
      category: prefill?.category || 'Makan & Jajan',
      wallet_name: prefill?.wallet_name || wallets[0]?.name || 'BSI AWAK',
      to_wallet_name: prefill?.to_wallet_name || 'OVO',
      amount: prefill?.amount ? String(prefill.amount) : '',
      wallet_name_2: 'Tunai',
      amount_2: '',
      notes: prefill?.notes || '',
    });
    setOpenForm(true);
  };

  const handleOpenEdit = (tx) => {
    setEditingId(tx.id);
    setUseSplit(false);
    setForm({
      date: tx.date || new Date().toISOString().slice(0, 10),
      title: tx.title || '',
      type: tx.type || 'expense',
      category: tx.category || (tx.type === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]),
      wallet_name: tx.wallet_name || wallets[0]?.name || 'BSI AWAK',
      to_wallet_name: tx.to_wallet_name || 'OVO',
      amount: String(tx.amount ?? ''),
      wallet_name_2: 'Tunai',
      amount_2: '',
      notes: tx.notes || '',
    });
    setOpenForm(true);
  };

  const handleSave = async () => {
    if (!form.title || !form.amount) return;

    if (!editingId && form.type === 'expense' && useSplit && Number(form.amount_2) > 0) {
      const splitNote = form.notes
        ? `[Split: ${form.wallet_name} + ${form.wallet_name_2}] ${form.notes}`
        : `[Split: ${form.wallet_name} + ${form.wallet_name_2}]`;

      await addTransaction({
        date: form.date,
        title: `${form.title} (${form.wallet_name})`,
        type: 'expense',
        category: form.category,
        wallet_name: form.wallet_name,
        to_wallet_name: null,
        amount: Number(form.amount),
        notes: splitNote,
      });
      await addTransaction({
        date: form.date,
        title: `${form.title} (${form.wallet_name_2})`,
        type: 'expense',
        category: form.category,
        wallet_name: form.wallet_name_2,
        to_wallet_name: null,
        amount: Number(form.amount_2),
        notes: splitNote,
      });
      setStatusMsg(`Split payment "${form.title}" berhasil dicatat di 2 dompet.`);
      setOpenForm(false);
      return;
    }

    const payload = {
      date: form.date,
      title: form.title,
      type: form.type,
      category: form.type === 'transfer' ? 'Mutasi Dompet' : form.category,
      wallet_name: form.wallet_name,
      to_wallet_name: form.type === 'transfer' ? form.to_wallet_name : null,
      amount: Number(form.amount),
      notes: form.notes,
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

  const walletOptions = useMemo(() => {
    const names = new Set(wallets.map((w) => w.name));
    if (form.wallet_name) names.add(form.wallet_name);
    if (form.to_wallet_name) names.add(form.to_wallet_name);
    if (form.wallet_name_2) names.add(form.wallet_name_2);
    return Array.from(names);
  }, [wallets, form.wallet_name, form.to_wallet_name, form.wallet_name_2]);

  const categoryOptions = useMemo(() => {
    const base = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (form.category && !base.includes(form.category) && form.type !== 'transfer') {
      return [form.category, ...base];
    }
    return base;
  }, [form.type, form.category]);

  const compactInputSx = {
    '& .MuiInputBase-input': { fontSize: 12, py: 0.65, px: 1 },
    '& .MuiSelect-select': { fontSize: 12, py: 0.65, px: 1 },
  };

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
            Menampilkan <strong>{filtered.length.toLocaleString('id-ID')}</strong> dari{' '}
            {transactions.length.toLocaleString('id-ID')} transaksi
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon fontSize="small" />} onClick={() => handleOpenAdd()}>
          Catat Transaksi
        </Button>
      </Stack>

      {/* Template Transaksi Rutin 1-Klik */}
      <Card>
        <CardContent sx={{ py: 1.5, px: 2.2, '&:last-child': { pb: 1.5 } }}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Stack direction="row" spacing={0.5} alignItems="center" mr={0.5}>
              <BoltIcon sx={{ fontSize: 16, color: 'primary.main' }} />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                CATAT CEPAT RUTIN:
              </Typography>
            </Stack>
            {templates.map((tpl) => (
              <Chip
                key={tpl.id}
                label={`${tpl.title} (${formatRupiah(tpl.amount)})`}
                size="small"
                variant="outlined"
                onClick={() => handleOpenAdd(tpl)}
                sx={{
                  cursor: 'pointer',
                  fontSize: 11.5,
                  '&:hover': {
                    borderColor: 'primary.main',
                    bgcolor: isDark ? 'rgba(20,184,166,0.12)' : 'rgba(15,118,110,0.06)',
                  },
                }}
              />
            ))}
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardContent sx={{ p: 2.5 }}>
          {/* Toolbar Pencarian Cepat, Filter Jenis & Ringkasan Hasil Filter */}
          <Grid container spacing={1.5} alignItems="center" mb={2}>
            <Grid size={{ xs: 12, md: 5 }}>
              <TextField
                fullWidth
                size="small"
                label="Pencarian cepat semua kolom..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
              />
            </Grid>
            <Grid size={{ xs: 8, md: 3 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Jenis Transaksi</InputLabel>
                <Select
                  value={filterType}
                  label="Jenis Transaksi"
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
            <Grid size={{ xs: 4, md: 4 }} sx={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                size="small"
                variant={hasActiveFilter ? 'contained' : 'outlined'}
                color={hasActiveFilter ? 'warning' : 'inherit'}
                startIcon={<ReplayIcon sx={{ fontSize: 15 }} />}
                disabled={!hasActiveFilter}
                onClick={handleResetFilters}
              >
                Reset Filter
              </Button>
            </Grid>
          </Grid>

          {/* Ringkasan Subtotal Dinamis sesuai Filter Aktif */}
          <Stack
            direction="row"
            spacing={1}
            flexWrap="wrap"
            useFlexGap
            mb={2}
            sx={{
              p: 1.2,
              borderRadius: 2,
              bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
              border: '1px solid',
              borderColor: 'divider',
            }}
          >
            <Chip
              size="small"
              label={`Masuk: ${formatRupiah(filteredSummary.income)}`}
              color="success"
              variant="outlined"
              className="font-mono-num"
              sx={{ fontSize: 11.5 }}
            />
            <Chip
              size="small"
              label={`Keluar: ${formatRupiah(filteredSummary.expense)}`}
              color="error"
              variant="outlined"
              className="font-mono-num"
              sx={{ fontSize: 11.5 }}
            />
            <Chip
              size="small"
              label={`Selisih: ${formatRupiah(filteredSummary.net)}`}
              color={filteredSummary.net >= 0 ? 'secondary' : 'error'}
              variant="outlined"
              className="font-mono-num"
              sx={{ fontSize: 11.5 }}
            />
          </Stack>

          <TableContainer>
            <Table size="small">
              <TableHead>
                {/* Baris 1: Header Kolom + Sortable */}
                <TableRow>
                  <TableCell sx={{ minWidth: 120 }}>
                    <TableSortLabel
                      active={orderBy === 'date'}
                      direction={orderBy === 'date' ? order : 'desc'}
                      onClick={() => handleRequestSort('date')}
                    >
                      Tanggal
                    </TableSortLabel>
                  </TableCell>
                  <TableCell sx={{ minWidth: 180 }}>
                    <TableSortLabel
                      active={orderBy === 'title'}
                      direction={orderBy === 'title' ? order : 'asc'}
                      onClick={() => handleRequestSort('title')}
                    >
                      Transaksi
                    </TableSortLabel>
                  </TableCell>
                  <TableCell sx={{ minWidth: 150 }}>
                    <TableSortLabel
                      active={orderBy === 'category'}
                      direction={orderBy === 'category' ? order : 'asc'}
                      onClick={() => handleRequestSort('category')}
                    >
                      Kategori
                    </TableSortLabel>
                  </TableCell>
                  <TableCell sx={{ minWidth: 135 }}>
                    <TableSortLabel
                      active={orderBy === 'wallet_name'}
                      direction={orderBy === 'wallet_name' ? order : 'asc'}
                      onClick={() => handleRequestSort('wallet_name')}
                    >
                      Dompet
                    </TableSortLabel>
                  </TableCell>
                  <TableCell sx={{ minWidth: 115 }}>
                    <TableSortLabel
                      active={orderBy === 'recorded_by'}
                      direction={orderBy === 'recorded_by' ? order : 'asc'}
                      onClick={() => handleRequestSort('recorded_by')}
                    >
                      Pencatat
                    </TableSortLabel>
                  </TableCell>
                  <TableCell align="right" sx={{ minWidth: 170 }}>
                    <TableSortLabel
                      active={orderBy === 'amount'}
                      direction={orderBy === 'amount' ? order : 'desc'}
                      onClick={() => handleRequestSort('amount')}
                    >
                      Nominal
                    </TableSortLabel>
                  </TableCell>
                  <TableCell align="center" sx={{ minWidth: 85 }}>
                    Aksi
                  </TableCell>
                </TableRow>

                {/* Baris 2: Filter Khusus Tiap Kolom */}
                <TableRow
                  sx={{
                    bgcolor: isDark ? 'rgba(255,255,255,0.025)' : '#f8fafc',
                    '& th': { py: 1, px: 1 },
                  }}
                >
                  <TableCell>
                    <TextField
                      size="small"
                      fullWidth
                      placeholder="2026-11..."
                      value={colFilters.date}
                      onChange={(e) => updateColFilter('date', e.target.value)}
                      sx={compactInputSx}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      size="small"
                      fullWidth
                      placeholder="Filter nama..."
                      value={colFilters.title}
                      onChange={(e) => updateColFilter('title', e.target.value)}
                      sx={compactInputSx}
                    />
                  </TableCell>
                  <TableCell>
                    <Select
                      size="small"
                      fullWidth
                      value={colFilters.category}
                      onChange={(e) => updateColFilter('category', e.target.value)}
                      sx={compactInputSx}
                    >
                      <MenuItem value="all">Semua</MenuItem>
                      {uniqueCategories.map((c) => (
                        <MenuItem key={c} value={c} sx={{ fontSize: 12.5 }}>
                          {c}
                        </MenuItem>
                      ))}
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Select
                      size="small"
                      fullWidth
                      value={colFilters.wallet}
                      onChange={(e) => updateColFilter('wallet', e.target.value)}
                      sx={compactInputSx}
                    >
                      <MenuItem value="all">Semua</MenuItem>
                      {uniqueWallets.map((w) => (
                        <MenuItem key={w} value={w} sx={{ fontSize: 12.5 }}>
                          {w}
                        </MenuItem>
                      ))}
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Select
                      size="small"
                      fullWidth
                      value={colFilters.recordedBy}
                      onChange={(e) => updateColFilter('recordedBy', e.target.value)}
                      sx={compactInputSx}
                    >
                      <MenuItem value="all">Semua</MenuItem>
                      {uniqueRecorders.map((r) => (
                        <MenuItem key={r} value={r} sx={{ fontSize: 12.5 }}>
                          {r}
                        </MenuItem>
                      ))}
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={0.6}>
                      <TextField
                        size="small"
                        type="number"
                        placeholder="Min"
                        value={colFilters.minAmount}
                        onChange={(e) => updateColFilter('minAmount', e.target.value)}
                        sx={compactInputSx}
                      />
                      <TextField
                        size="small"
                        type="number"
                        placeholder="Max"
                        value={colFilters.maxAmount}
                        onChange={(e) => updateColFilter('maxAmount', e.target.value)}
                        sx={compactInputSx}
                      />
                    </Stack>
                  </TableCell>
                  <TableCell align="center">
                    {hasActiveFilter && (
                      <Tooltip title="Bersihkan semua filter">
                        <IconButton size="small" color="warning" onClick={handleResetFilters}>
                          <ReplayIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                      <Typography variant="body2" color="text.secondary" mb={1}>
                        Tidak ada transaksi yang cocok dengan filter tersebut.
                      </Typography>
                      {hasActiveFilter && (
                        <Button size="small" variant="outlined" onClick={handleResetFilters}>
                          Reset Semua Filter
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered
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
                          <Chip
                            label={t.category}
                            size="small"
                            sx={{ ...getCategoryStyle(t.category, isDark), fontSize: 11, height: 22 }}
                          />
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
                        <TableCell align="center" sx={{ whiteSpace: 'nowrap' }}>
                          <Tooltip title="Edit transaksi">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => handleOpenEdit(t)}
                              sx={{ opacity: 0.78, '&:hover': { opacity: 1 } }}
                            >
                              <EditIcon sx={{ fontSize: 16 }} />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Hapus transaksi">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => setDeleteTarget(t)}
                              sx={{ opacity: 0.78, '&:hover': { opacity: 1 } }}
                            >
                              <DeleteIcon sx={{ fontSize: 16 }} />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))
                )}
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

      {/* Dialog Tambah / Edit Transaksi + Split Payment */}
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
                setUseSplit(false);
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
              slotProps={{ inputLabel: { shrink: true } }}
              fullWidth
              size="small"
            />
            <TextField
              label="Nama Transaksi"
              placeholder="Contoh: Susu Arkana, Gaji ASN, Makan Huma"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              fullWidth
              size="small"
              required
            />

            {!editingId && form.type === 'expense' && (
              <FormControlLabel
                control={
                  <Switch
                    size="small"
                    checked={useSplit}
                    onChange={(e) => setUseSplit(e.target.checked)}
                  />
                }
                label={
                  <Typography variant="body2" fontWeight={600}>
                    Split Payment (Bayar pakai 2 dompet sekaligus)
                  </Typography>
                }
              />
            )}

            <Grid container spacing={1.5}>
              <Grid size={{ xs: useSplit ? 6 : 12 }}>
                <FormControl fullWidth size="small">
                  <InputLabel>
                    {form.type === 'transfer'
                      ? 'Dari Dompet'
                      : useSplit
                      ? 'Dompet 1'
                      : 'Dompet / Rekening'}
                  </InputLabel>
                  <Select
                    value={form.wallet_name}
                    label={
                      form.type === 'transfer'
                        ? 'Dari Dompet'
                        : useSplit
                        ? 'Dompet 1'
                        : 'Dompet / Rekening'
                    }
                    onChange={(e) => setForm({ ...form, wallet_name: e.target.value })}
                  >
                    {walletOptions.map((name) => (
                      <MenuItem key={name} value={name}>{name}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: useSplit ? 6 : 12 }}>
                <TextField
                  label={useSplit ? 'Nominal Dompet 1 (Rp)' : 'Nominal (Rp)'}
                  type="number"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  fullWidth
                  size="small"
                  required
                />
              </Grid>
            </Grid>

            {useSplit && (
              <>
                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 6 }}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Dompet 2</InputLabel>
                      <Select
                        value={form.wallet_name_2}
                        label="Dompet 2"
                        onChange={(e) => setForm({ ...form, wallet_name_2: e.target.value })}
                      >
                        {walletOptions.map((name) => (
                          <MenuItem key={name} value={name}>{name}</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <TextField
                      label="Nominal Dompet 2 (Rp)"
                      type="number"
                      value={form.amount_2}
                      onChange={(e) => setForm({ ...form, amount_2: e.target.value })}
                      fullWidth
                      size="small"
                      required
                    />
                  </Grid>
                </Grid>
                <Alert severity="info" sx={{ py: 0.3 }}>
                  Total gabungan:{' '}
                  <strong>{formatRupiah((Number(form.amount) || 0) + (Number(form.amount_2) || 0))}</strong>
                </Alert>
              </>
            )}

            {form.type === 'transfer' ? (
              <FormControl fullWidth size="small">
                <InputLabel>Ke Dompet Tujuan</InputLabel>
                <Select
                  value={form.to_wallet_name}
                  label="Ke Dompet Tujuan"
                  onChange={(e) => setForm({ ...form, to_wallet_name: e.target.value })}
                >
                  {walletOptions.map((name) => (
                    <MenuItem key={name} value={name}>{name}</MenuItem>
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
                    <MenuItem key={c} value={c}>{c}</MenuItem>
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
          <Button onClick={() => setOpenForm(false)} color="inherit">Batal</Button>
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
            <Button color="inherit" size="small" startIcon={<UndoIcon />} onClick={handleUndo} sx={{ fontWeight: 700 }}>
              UNDO
            </Button>
          }
        >
          Transaksi &ldquo;{lastDeleted?.title}&rdquo; dihapus.
        </Alert>
      </Snackbar>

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
