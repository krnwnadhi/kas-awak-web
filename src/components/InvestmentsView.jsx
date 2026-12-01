import React, { useState } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Grid,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  IconButton,
  Snackbar,
  Alert,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DeleteIcon from '@mui/icons-material/Delete';
import UndoIcon from '@mui/icons-material/Undo';
import { useFinance } from '../context/FinanceContext';
import { formatRupiah } from '../utils/formatters';
import ConfirmDeleteDialog from './ConfirmDeleteDialog';

export default function InvestmentsView() {
  const {
    investments,
    addInvestment,
    updateInvestmentStatus,
    deleteInvestment,
    restoreInvestment,
  } = useFinance();

  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [lastDeleted, setLastDeleted] = useState(null);
  const [undoOpen, setUndoOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    asset_type: 'Proyek',
    start_date: new Date().toISOString().slice(0, 10),
    principal_amount: '',
    remaining_principal: '',
    unit_info: '',
    status: 'Berjalan',
    notes: '',
  });

  const handleSave = async () => {
    if (!form.name || !form.principal_amount) return;
    await addInvestment({
      ...form,
      principal_amount: Number(form.principal_amount),
      remaining_principal: Number(form.remaining_principal || form.principal_amount),
      realized_profit: 0,
    });
    setOpen(false);
    setForm({ ...form, name: '', principal_amount: '', remaining_principal: '', unit_info: '', notes: '' });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const removed = await deleteInvestment(deleteTarget.id);
    setLastDeleted(removed || deleteTarget);
    setDeleteTarget(null);
    setUndoOpen(true);
  };

  const handleUndo = async () => {
    if (!lastDeleted) return;
    await restoreInvestment(lastDeleted);
    setUndoOpen(false);
    setLastDeleted(null);
  };

  const totalModalAktif = investments
    .filter((i) => i.status !== 'Lunas')
    .reduce((a, b) => a + (Number(b.remaining_principal) || 0), 0);

  return (
    <Stack spacing={2.5}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={2}>
        <div>
          <Typography variant="h5">Investasi, Proyek & Aset</Typography>
          <Typography variant="body2" color="text.secondary">
            Total Modal/Aset Aktif Berjalan: <strong>{formatRupiah(totalModalAktif)}</strong>
          </Typography>
        </div>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
          Tambah Investasi / Aset
        </Button>
      </Stack>

      <Grid container spacing={2}>
        {investments.map((inv) => (
          <Grid size={{ xs: 12, md: 6 }} key={inv.id}>
            <Card>
              <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" mb={1}>
                  <div>
                    <Chip label={inv.asset_type} size="small" sx={{ mb: 0.5 }} />
                    <Typography variant="h6">{inv.name}</Typography>
                  </div>
                  <Stack direction="row" spacing={0.5} alignItems="center">
                    <Chip
                      label={inv.status}
                      color={inv.status === 'Lunas' ? 'success' : 'warning'}
                      size="small"
                    />
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => setDeleteTarget(inv)}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                </Stack>
                <Typography variant="body2" color="text.secondary" mb={1.5}>
                  Mulai: {inv.start_date} {inv.unit_info ? `• ${inv.unit_info}` : ''}
                </Typography>
                <Grid container spacing={1} mb={1.5}>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary">Modal Awal</Typography>
                    <Typography variant="body1" fontWeight={700}>
                      {formatRupiah(inv.principal_amount)}
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary">Sisa Modal Aktif</Typography>
                    <Typography variant="body1" fontWeight={700} color="primary.main">
                      {formatRupiah(inv.remaining_principal)}
                    </Typography>
                  </Grid>
                </Grid>
                {inv.status !== 'Lunas' && (
                  <Button
                    size="small"
                    variant="outlined"
                    color="success"
                    startIcon={<CheckCircleIcon />}
                    onClick={() => updateInvestmentStatus(inv.id, 'Lunas')}
                  >
                    Tandai Lunas
                  </Button>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Tambah Catatan Investasi / Aset</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField label="Nama Proyek / Aset" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} size="small" fullWidth />
            <TextField select label="Jenis" value={form.asset_type} onChange={(e) => setForm({ ...form, asset_type: e.target.value })} size="small" fullWidth>
              <MenuItem value="Proyek">Proyek / Bagi Hasil</MenuItem>
              <MenuItem value="Emas">Emas / Logam Mulia</MenuItem>
              <MenuItem value="Saham/Usaha">Saham / Usaha</MenuItem>
              <MenuItem value="Properti">Properti / Tanah</MenuItem>
            </TextField>
            <TextField label="Tanggal Mulai" type="date" slotProps={{ inputLabel: { shrink: true } }} value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} size="small" fullWidth />
            <TextField label="Modal Awal (Rp)" type="number" value={form.principal_amount} onChange={(e) => setForm({ ...form, principal_amount: e.target.value })} size="small" fullWidth />
            <TextField label="Info Tempo / Berat Emas" placeholder="Misal: Tempo 3 bulan / 12% atau LM 10 Gr" value={form.unit_info} onChange={(e) => setForm({ ...form, unit_info: e.target.value })} size="small" fullWidth />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Batal</Button>
          <Button variant="contained" onClick={handleSave}>Simpan</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title="Hapus Catatan Investasi?"
        itemLabel={deleteTarget?.name}
        itemDetail={deleteTarget ? `Modal: ${formatRupiah(deleteTarget.principal_amount)}` : ''}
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
          Investasi &ldquo;{lastDeleted?.name}&rdquo; dihapus.
        </Alert>
      </Snackbar>
    </Stack>
  );
}
