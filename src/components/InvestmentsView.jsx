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
  Box,
  Tooltip,
  Divider,
  Switch,
  FormControlLabel,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ReplayIcon from '@mui/icons-material/Replay';
import DeleteIcon from '@mui/icons-material/Delete';
import UndoIcon from '@mui/icons-material/Undo';
import { useFinance } from '../context/FinanceContext';
import { formatRupiah } from '../utils/formatters';
import ConfirmDeleteDialog from './ConfirmDeleteDialog';
import { StaggerItem } from './Motion';

export default function InvestmentsView() {
  const {
    investments,
    wallets,
    addInvestment,
    updateInvestment,
    updateInvestmentStatus,
    deleteInvestment,
    restoreInvestment,
  } = useFinance();

  const [openForm, setOpenForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [lastDeleted, setLastDeleted] = useState(null);
  const [undoOpen, setUndoOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Fitur 6: Dialog Konfirmasi Pelunasan + Sinkronisasi ke Dompet
  const [settleTarget, setSettleTarget] = useState(null);
  const [settleForm, setSettleForm] = useState({
    recordToWallet: true,
    walletName: 'BSI AWAK',
    principalReturn: '',
    profitAmount: '0',
  });

  const [form, setForm] = useState({
    name: '',
    asset_type: 'Proyek',
    start_date: new Date().toISOString().slice(0, 10),
    due_date: '',
    principal_amount: '',
    remaining_principal: '',
    realized_profit: '',
    unit_info: '',
    status: 'Berjalan',
    notes: '',
  });

  const handleOpenAdd = () => {
    setEditingId(null);
    setForm({
      name: '',
      asset_type: 'Proyek',
      start_date: new Date().toISOString().slice(0, 10),
      due_date: '',
      principal_amount: '',
      remaining_principal: '',
      realized_profit: '0',
      unit_info: '',
      status: 'Berjalan',
      notes: '',
    });
    setOpenForm(true);
  };

  const handleOpenEdit = (inv) => {
    setEditingId(inv.id);
    setForm({
      name: inv.name || '',
      asset_type: inv.asset_type || 'Proyek',
      start_date: inv.start_date || new Date().toISOString().slice(0, 10),
      due_date: inv.due_date || '',
      principal_amount: String(inv.principal_amount ?? ''),
      remaining_principal: String(inv.remaining_principal ?? ''),
      realized_profit: String(inv.realized_profit ?? 0),
      unit_info: inv.unit_info || '',
      status: inv.status || 'Berjalan',
      notes: inv.notes || '',
    });
    setOpenForm(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.principal_amount) return;
    const principal = Number(form.principal_amount) || 0;
    const remaining =
      form.status === 'Lunas'
        ? 0
        : form.remaining_principal !== ''
        ? Number(form.remaining_principal)
        : principal;

    const payload = {
      name: form.name.trim(),
      asset_type: form.asset_type,
      start_date: form.start_date,
      due_date: form.due_date || null,
      principal_amount: principal,
      remaining_principal: remaining,
      realized_profit: Number(form.realized_profit) || 0,
      unit_info: form.unit_info.trim(),
      status: form.status,
      notes: form.notes.trim(),
    };

    if (editingId) {
      await updateInvestment(editingId, payload);
      setStatusMsg(`Catatan "${payload.name}" berhasil diperbarui.`);
    } else {
      await addInvestment(payload);
      setStatusMsg(`Catatan "${payload.name}" berhasil ditambahkan.`);
    }
    setOpenForm(false);
    setEditingId(null);
  };

  const handleClickToggleLunas = async (inv) => {
    if (inv.status === 'Lunas') {
      await updateInvestmentStatus(inv.id, 'Berjalan');
      setStatusMsg(`"${inv.name}" dikembalikan ke status Belum Lunas (Berjalan).`);
    } else {
      // Buka dialog opsi pencairan ke Dompet
      setSettleTarget(inv);
      setSettleForm({
        recordToWallet: true,
        walletName: wallets[0]?.name || 'BSI AWAK',
        principalReturn: String(inv.remaining_principal || inv.principal_amount || 0),
        profitAmount: '0',
      });
    }
  };

  const handleConfirmSettle = async () => {
    if (!settleTarget) return;
    await updateInvestmentStatus(settleTarget.id, 'Lunas', {
      recordToWallet: settleForm.recordToWallet,
      walletName: settleForm.walletName,
      principalReturn: Number(settleForm.principalReturn) || 0,
      profitAmount: Number(settleForm.profitAmount) || 0,
    });
    setStatusMsg(
      settleForm.recordToWallet
        ? `"${settleTarget.name}" Lunas & pencairan otomatis dicatat ke ${settleForm.walletName}.`
        : `"${settleTarget.name}" ditandai Lunas.`
    );
    setSettleTarget(null);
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
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        spacing={2}
      >
        <Box>
          <Typography variant="h5">Investasi, Proyek & Aset</Typography>
          <Typography variant="body2" color="text.secondary">
            Total Modal/Aset Aktif Berjalan:{' '}
            <Box component="span" className="font-mono-num" sx={{ fontWeight: 700, color: 'primary.main' }}>
              {formatRupiah(totalModalAktif)}
            </Box>
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon fontSize="small" />} onClick={handleOpenAdd}>
          Tambah Investasi / Aset
        </Button>
      </Stack>

      <Grid container spacing={2}>
        {investments.map((inv, idx) => (
          <Grid size={{ xs: 12, md: 6 }} key={inv.id}>
            <StaggerItem index={idx}>
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start" mb={1.2}>
                    <Box sx={{ pr: 1 }}>
                      <Chip
                        label={inv.asset_type}
                        size="small"
                        color="primary"
                        variant="outlined"
                        sx={{ mb: 0.8, height: 22, fontSize: 11 }}
                      />
                      <Typography variant="h6" lineHeight={1.25}>
                        {inv.name}
                      </Typography>
                    </Box>

                    <Stack direction="row" spacing={0.5} alignItems="center">
                      <Chip
                        label={inv.status}
                        color={inv.status === 'Lunas' ? 'success' : 'warning'}
                        variant="outlined"
                        size="small"
                        sx={{ height: 24, fontWeight: 600 }}
                      />
                      <Tooltip title="Edit investasi/aset">
                        <IconButton size="small" color="primary" onClick={() => handleOpenEdit(inv)}>
                          <EditIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Hapus catatan">
                        <IconButton size="small" color="error" onClick={() => setDeleteTarget(inv)}>
                          <DeleteIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </Stack>

                  <Typography variant="caption" color="text.secondary" display="block" mb={1.8}>
                    Mulai: {inv.start_date}
                    {inv.due_date ? ` • Tempo: ${inv.due_date}` : ''}
                    {inv.unit_info ? ` • ${inv.unit_info}` : ''}
                  </Typography>

                  <Grid container spacing={1.5} mb={1.8}>
                    <Grid size={{ xs: 6 }}>
                      <Typography variant="caption" color="text.secondary">Modal Awal</Typography>
                      <Typography className="font-mono-num" variant="body1" fontWeight={700}>
                        {formatRupiah(inv.principal_amount)}
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <Typography variant="caption" color="text.secondary">Sisa Modal Aktif</Typography>
                      <Typography
                        className="font-mono-num"
                        variant="body1"
                        fontWeight={700}
                        color={inv.status === 'Lunas' ? 'success.main' : 'primary.main'}
                      >
                        {formatRupiah(inv.remaining_principal)}
                      </Typography>
                    </Grid>
                  </Grid>

                  {inv.notes && (
                    <Typography variant="caption" color="text.secondary" display="block" mb={1.5}>
                      Catatan: {inv.notes}
                    </Typography>
                  )}

                  <Divider sx={{ my: 1.5 }} />

                  <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="center">
                    {inv.status !== 'Lunas' ? (
                      <Button
                        size="small"
                        variant="outlined"
                        color="success"
                        startIcon={<CheckCircleIcon sx={{ fontSize: 16 }} />}
                        onClick={() => handleClickToggleLunas(inv)}
                      >
                        Tandai Lunas
                      </Button>
                    ) : (
                      <Button
                        size="small"
                        variant="outlined"
                        color="warning"
                        startIcon={<ReplayIcon sx={{ fontSize: 16 }} />}
                        onClick={() => handleClickToggleLunas(inv)}
                      >
                        Tandai Belum Lunas
                      </Button>
                    )}

                    <Button
                      size="small"
                      color="inherit"
                      startIcon={<EditIcon sx={{ fontSize: 15 }} />}
                      onClick={() => handleOpenEdit(inv)}
                    >
                      Edit Detail
                    </Button>
                  </Stack>
                </CardContent>
              </Card>
            </StaggerItem>
          </Grid>
        ))}
      </Grid>

      {/* Dialog Pelunasan + Sinkronisasi Pencairan ke Dompet (Fitur 6) */}
      <Dialog open={Boolean(settleTarget)} onClose={() => setSettleTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Pelunasan Investasi</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={0.5}>
            <Typography variant="body2" color="text.secondary">
              Menandai <strong>{settleTarget?.name}</strong> sebagai <strong>Lunas</strong>.
            </Typography>
            <FormControlLabel
              control={
                <Switch
                  checked={settleForm.recordToWallet}
                  onChange={(e) => setSettleForm({ ...settleForm, recordToWallet: e.target.checked })}
                />
              }
              label={
                <Typography variant="body2" fontWeight={600}>
                  Catat dana cair sebagai Pemasukan di Dompet
                </Typography>
              }
            />
            {settleForm.recordToWallet && (
              <>
                <TextField
                  select
                  size="small"
                  label="Masuk ke Dompet"
                  value={settleForm.walletName}
                  onChange={(e) => setSettleForm({ ...settleForm, walletName: e.target.value })}
                  fullWidth
                >
                  {wallets.map((w) => (
                    <MenuItem key={w.id} value={w.name}>{w.name}</MenuItem>
                  ))}
                </TextField>
                <TextField
                  size="small"
                  type="number"
                  label="Pengembalian Modal (Rp)"
                  value={settleForm.principalReturn}
                  onChange={(e) => setSettleForm({ ...settleForm, principalReturn: e.target.value })}
                  fullWidth
                />
                <TextField
                  size="small"
                  type="number"
                  label="Laba / Bagi Hasil Diterima (Rp)"
                  value={settleForm.profitAmount}
                  onChange={(e) => setSettleForm({ ...settleForm, profitAmount: e.target.value })}
                  fullWidth
                />
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setSettleTarget(null)} color="inherit">Batal</Button>
          <Button variant="contained" color="success" onClick={handleConfirmSettle}>
            Konfirmasi Lunas
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Tambah / Edit Investasi */}
      <Dialog open={openForm} onClose={() => setOpenForm(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingId ? 'Edit Investasi / Aset' : 'Tambah Catatan Investasi / Aset'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField label="Nama Proyek / Aset" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} size="small" fullWidth required />
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 6 }}>
                <TextField select label="Jenis" value={form.asset_type} onChange={(e) => setForm({ ...form, asset_type: e.target.value })} size="small" fullWidth>
                  <MenuItem value="Proyek">Proyek / Bagi Hasil</MenuItem>
                  <MenuItem value="Emas">Emas / Logam Mulia</MenuItem>
                  <MenuItem value="Saham/Usaha">Saham / Usaha</MenuItem>
                  <MenuItem value="Properti">Properti / Tanah</MenuItem>
                </TextField>
              </Grid>
              <Grid size={{ xs: 6 }}>
                <TextField select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} size="small" fullWidth>
                  <MenuItem value="Berjalan">Berjalan (Belum Lunas)</MenuItem>
                  <MenuItem value="Aktif">Aktif (Aset Disimpan)</MenuItem>
                  <MenuItem value="Lunas">Lunas</MenuItem>
                </TextField>
              </Grid>
            </Grid>
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 6 }}>
                <TextField label="Tanggal Mulai" type="date" slotProps={{ inputLabel: { shrink: true } }} value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} size="small" fullWidth />
              </Grid>
              <Grid size={{ xs: 6 }}>
                <TextField label="Jatuh Tempo (Opsional)" type="date" slotProps={{ inputLabel: { shrink: true } }} value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} size="small" fullWidth />
              </Grid>
            </Grid>
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 6 }}>
                <TextField label="Modal Awal (Rp)" type="number" value={form.principal_amount} onChange={(e) => setForm({ ...form, principal_amount: e.target.value })} size="small" fullWidth required />
              </Grid>
              <Grid size={{ xs: 6 }}>
                <TextField label="Sisa Modal Aktif (Rp)" type="number" value={form.status === 'Lunas' ? '0' : form.remaining_principal} disabled={form.status === 'Lunas'} onChange={(e) => setForm({ ...form, remaining_principal: e.target.value })} size="small" fullWidth />
              </Grid>
            </Grid>
            <TextField label="Laba / Bagi Hasil Terealisasi (Rp)" type="number" value={form.realized_profit} onChange={(e) => setForm({ ...form, realized_profit: e.target.value })} size="small" fullWidth />
            <TextField label="Info Tempo / Berat Emas" placeholder="Misal: Tempo 3 bulan / 12% atau LM 10 Gr" value={form.unit_info} onChange={(e) => setForm({ ...form, unit_info: e.target.value })} size="small" fullWidth />
            <TextField label="Catatan Tambahan" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} size="small" fullWidth multiline rows={2} />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpenForm(false)} color="inherit">Batal</Button>
          <Button variant="contained" onClick={handleSave}>{editingId ? 'Simpan Perubahan' : 'Simpan'}</Button>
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

      <Snackbar open={undoOpen} autoHideDuration={7000} onClose={() => setUndoOpen(false)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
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
          Investasi &ldquo;{lastDeleted?.name}&rdquo; dihapus.
        </Alert>
      </Snackbar>

      <Snackbar open={Boolean(statusMsg)} autoHideDuration={4000} onClose={() => setStatusMsg('')} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert severity="success" variant="filled" onClose={() => setStatusMsg('')}>
          {statusMsg}
        </Alert>
      </Snackbar>
    </Stack>
  );
}
