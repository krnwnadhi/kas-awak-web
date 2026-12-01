import React, { useState } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  Snackbar,
  Alert,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import UndoIcon from '@mui/icons-material/Undo';
import { useFinance } from '../context/FinanceContext';
import { formatRupiah } from '../utils/formatters';
import ConfirmDeleteDialog from './ConfirmDeleteDialog';

export default function EventsView() {
  const {
    eventExpenses,
    addEventExpense,
    toggleEventStatus,
    deleteEventExpense,
    restoreEventExpense,
  } = useFinance();

  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [lastDeleted, setLastDeleted] = useState(null);
  const [undoOpen, setUndoOpen] = useState(false);

  const [form, setForm] = useState({
    event_name: 'Olimpiade Sekolah 2026',
    date: new Date().toISOString().slice(0, 10),
    title: '',
    amount: '',
    split_count: 4,
    funding_source: 'Talangan',
    status: 'Belum Reimburse',
  });

  const handleSave = async () => {
    if (!form.title || !form.amount) return;
    await addEventExpense({
      ...form,
      amount: Number(form.amount),
      split_count: Math.max(1, Number(form.split_count) || 1),
    });
    setOpen(false);
    setForm({ ...form, title: '', amount: '' });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const removed = await deleteEventExpense(deleteTarget.id);
    setLastDeleted(removed || deleteTarget);
    setDeleteTarget(null);
    setUndoOpen(true);
  };

  const handleUndo = async () => {
    if (!lastDeleted) return;
    await restoreEventExpense(lastDeleted);
    setUndoOpen(false);
    setLastDeleted(null);
  };

  return (
    <Stack spacing={2.5}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={2}>
        <div>
          <Typography variant="h5">Dana Kegiatan & Reimburse Sekolah</Typography>
          <Typography variant="body2" color="text.secondary">
            Terpisah dari kas rumah tangga — mendukung pembagian biaya per orang (Split Bill)
          </Typography>
        </div>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
          Tambah Biaya Kegiatan
        </Button>
      </Stack>

      <Card>
        <CardContent>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: 'action.hover' }}>
                  <TableCell><strong>Kegiatan</strong></TableCell>
                  <TableCell><strong>Tanggal</strong></TableCell>
                  <TableCell><strong>Rincian</strong></TableCell>
                  <TableCell align="right"><strong>Total Biaya</strong></TableCell>
                  <TableCell align="right"><strong>Per Orang</strong></TableCell>
                  <TableCell><strong>Sumber</strong></TableCell>
                  <TableCell align="center"><strong>Status</strong></TableCell>
                  <TableCell align="center"><strong>Aksi</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {eventExpenses.map((e) => (
                  <TableRow key={e.id} hover>
                    <TableCell><strong>{e.event_name}</strong></TableCell>
                    <TableCell>{e.date}</TableCell>
                    <TableCell>{e.title}</TableCell>
                    <TableCell align="right">{formatRupiah(e.amount)}</TableCell>
                    <TableCell align="right">
                      {formatRupiah(Math.round(e.amount / (e.split_count || 1)))}{' '}
                      <Typography component="span" variant="caption" color="text.secondary">
                        (/{e.split_count})
                      </Typography>
                    </TableCell>
                    <TableCell>{e.funding_source}</TableCell>
                    <TableCell align="center">
                      <Chip
                        label={e.status}
                        size="small"
                        color={e.status === 'Lunas' ? 'success' : 'warning'}
                        onClick={() => toggleEventStatus(e.id)}
                        sx={{ cursor: 'pointer' }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <IconButton size="small" color="error" onClick={() => setDeleteTarget(e)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Tambah Pengeluaran Kegiatan</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField label="Nama Kegiatan" value={form.event_name} onChange={(e) => setForm({ ...form, event_name: e.target.value })} size="small" fullWidth />
            <TextField label="Tanggal" type="date" slotProps={{ inputLabel: { shrink: true } }} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} size="small" fullWidth />
            <TextField label="Rincian Biaya" placeholder="Misal: Hotel 2 Malam / Grab Bandara" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} size="small" fullWidth />
            <TextField label="Total Nominal (Rp)" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} size="small" fullWidth />
            <TextField label="Dibagi Berapa Orang?" type="number" value={form.split_count} onChange={(e) => setForm({ ...form, split_count: e.target.value })} size="small" fullWidth />
            <TextField label="Sumber Dana" value={form.funding_source} onChange={(e) => setForm({ ...form, funding_source: e.target.value })} size="small" fullWidth />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Batal</Button>
          <Button variant="contained" onClick={handleSave}>Simpan</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title="Hapus Biaya Kegiatan?"
        itemLabel={deleteTarget?.title}
        itemDetail={deleteTarget ? `${deleteTarget.event_name} • ${formatRupiah(deleteTarget.amount)}` : ''}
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
            <Button color="inherit" size="small" startIcon={<UndoIcon />} onClick={handleUndo} sx={{ fontWeight: 800 }}>
              UNDO
            </Button>
          }
        >
          Biaya &ldquo;{lastDeleted?.title}&rdquo; dihapus.
        </Alert>
      </Snackbar>
    </Stack>
  );
}
