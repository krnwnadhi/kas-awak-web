import React, { useState } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Stack,
  Grid,
  Chip,
  TextField,
  Button,
  Divider,
  MenuItem,
  Alert,
} from '@mui/material';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import { useFinance } from '../context/FinanceContext';
import { formatRupiah } from '../utils/formatters';

export default function UsersSettingsView() {
  const { users, allWallets, reconcileWallet, addUserProfile } = useFinance();
  const [editBalances, setEditBalances] = useState({});
  const [savedMsg, setSavedMsg] = useState('');
  const [newUser, setNewUser] = useState({ name: '', email: '', role: 'anak', wallet: 'BSI Arkana' });

  const handleSaveBalance = async (w) => {
    const val = editBalances[w.id];
    if (val === undefined || val === '') return;
    await reconcileWallet(w.id, Number(val));
    setSavedMsg(`Saldo ${w.name} berhasil disesuaikan menjadi ${formatRupiah(val)}.`);
  };

  const handleAddUser = () => {
    if (!newUser.name || !newUser.email) return;
    addUserProfile({
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      avatar: newUser.name[0].toUpperCase(),
      allowedWallets: newUser.role === 'admin' ? ['ALL'] : [newUser.wallet],
    });
    setNewUser({ name: '', email: '', role: 'anak', wallet: 'BSI Arkana' });
  };

  return (
    <Stack spacing={3}>
      <Typography variant="h5">Manajemen Akun Keluarga & Rekonsiliasi Dompet</Typography>
      {savedMsg && <Alert severity="success" onClose={() => setSavedMsg('')}>{savedMsg}</Alert>}

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" mb={1}>
                Rekonsiliasi Saldo Dompet
              </Typography>
              <Typography variant="body2" color="text.secondary" mb={2}>
                Sesuaikan saldo aplikasi dengan saldo riil di m-banking Anda kapan saja.
              </Typography>
              <Stack spacing={1.5}>
                {allWallets.map((w) => (
                  <Stack key={w.id} direction="row" spacing={1} alignItems="center">
                    <TextField
                      size="small"
                      fullWidth
                      label={`${w.name} (Saat ini: ${formatRupiah(w.currentBalance)})`}
                      type="number"
                      value={editBalances[w.id] ?? ''}
                      placeholder={String(w.currentBalance)}
                      onChange={(e) => setEditBalances({ ...editBalances, [w.id]: e.target.value })}
                    />
                    <Button variant="outlined" onClick={() => handleSaveBalance(w)}>
                      Update
                    </Button>
                  </Stack>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" mb={1.5}>
                Daftar Akun & Hak Akses (Role)
              </Typography>
              <Stack spacing={1.2} mb={2.5}>
                {users.map((u) => (
                  <Stack
                    key={u.id}
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{
                      p: 1.2,
                      bgcolor: 'action.hover',
                      borderRadius: 2,
                      border: '1px solid',
                      borderColor: 'divider',
                    }}
                  >
                    <div>
                      <Typography variant="body2" fontWeight={700}>{u.name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {u.email} • Akses: {u.allowedWallets?.join(', ')}
                      </Typography>
                    </div>
                    <Chip label={u.role.toUpperCase()} size="small" color={u.role === 'admin' ? 'primary' : 'secondary'} />
                  </Stack>
                ))}
              </Stack>

              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle2" fontWeight={700} mb={1.5}>
                Tambah Anggota Baru (Anak / Operasional)
              </Typography>
              <Stack spacing={1.5}>
                <TextField size="small" label="Nama Lengkap" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} />
                <TextField size="small" label="Email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} />
                <TextField select size="small" label="Role" value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}>
                  <MenuItem value="admin">Admin (Akses Penuh)</MenuItem>
                  <MenuItem value="anak">Anak (Hanya Dompet Tertentu)</MenuItem>
                  <MenuItem value="operasional">Operasional (Belanja/Event)</MenuItem>
                </TextField>
                {newUser.role !== 'admin' && (
                  <TextField select size="small" label="Dompet yang Diizinkan" value={newUser.wallet} onChange={(e) => setNewUser({ ...newUser, wallet: e.target.value })}>
                    {allWallets.map((w) => (
                      <MenuItem key={w.id} value={w.name}>{w.name}</MenuItem>
                    ))}
                  </TextField>
                )}
                <Button variant="contained" startIcon={<PersonAddIcon />} onClick={handleAddUser}>
                  Tambah Akun
                </Button>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Stack>
  );
}
