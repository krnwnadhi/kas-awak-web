import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Divider,
  Stack,
  Avatar,
  Chip,
  Alert,
} from '@mui/material';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import CloudDoneIcon from '@mui/icons-material/CloudDone';
import LaptopMacIcon from '@mui/icons-material/LaptopMac';
import { useFinance } from '../context/FinanceContext';

export default function LoginScreen() {
  const { users, loginQuick, loginSupabase, isSupabaseConfigured } = useFinance();
  const [email, setEmail] = useState('adhi@adhikurniawan.my.id');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isSupabaseConfigured) {
      const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (found) {
        loginQuick(found);
      } else {
        setError('Email tidak ditemukan. Gunakan tombol Masuk Cepat di bawah untuk Mode Lokal.');
      }
      return;
    }
    setLoading(true);
    try {
      await loginSupabase(email, password);
    } catch (err) {
      setError(err.message || 'Gagal login ke Supabase.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 2,
        background: 'linear-gradient(135deg, #0f766e 0%, #1e3a8a 100%)',
      }}
    >
      <Card sx={{ maxWidth: 440, width: '100%', p: 1, borderRadius: 4 }}>
        <CardContent>
          <Stack alignItems="center" spacing={1} mb={3}>
            <Avatar sx={{ bgcolor: 'primary.main', width: 56, height: 56 }}>
              <AccountBalanceWalletIcon fontSize="large" />
            </Avatar>
            <Typography variant="h5">Kas AWAK</Typography>
            <Typography variant="body2" color="text.secondary" textAlign="center">
              Aplikasi Keuangan Rumah Tangga Adhi & Atikah
            </Typography>
            <Chip
              size="small"
              icon={isSupabaseConfigured ? <CloudDoneIcon /> : <LaptopMacIcon />}
              label={
                isSupabaseConfigured
                  ? 'Terhubung Supabase Cloud'
                  : 'Mode Lokal (Siap Uji Coba & Upload Excel)'
              }
              color={isSupabaseConfigured ? 'success' : 'default'}
              variant="outlined"
            />
          </Stack>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit}>
            <Stack spacing={2}>
              <TextField
                label="Email Akun"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                fullWidth
                size="small"
                required
              />
              <TextField
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                fullWidth
                size="small"
                placeholder={isSupabaseConfigured ? 'Masukkan password' : 'Kosongkan untuk mode lokal'}
              />
              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={loading}
              >
                {loading ? 'Memproses...' : 'Masuk'}
              </Button>
            </Stack>
          </form>

          <Divider sx={{ my: 3 }}>
            <Typography variant="caption" color="text.secondary">
              MASUK CEPAT (PILIH AKUN KELUARGA)
            </Typography>
          </Divider>

          <Stack spacing={1.2}>
            {users.map((u) => (
              <Button
                key={u.id}
                variant="outlined"
                onClick={() => loginQuick(u)}
                sx={{
                  justifyContent: 'space-between',
                  py: 1,
                  borderColor: '#cbd5e1',
                  color: 'text.primary',
                }}
              >
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <Avatar sx={{ width: 30, height: 30, bgcolor: u.role === 'admin' ? 'primary.main' : 'secondary.main', fontSize: 14 }}>
                    {u.avatar}
                  </Avatar>
                  <Box textAlign="left">
                    <Typography variant="body2" fontWeight={700}>
                      {u.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {u.email}
                    </Typography>
                  </Box>
                </Stack>
                <Chip
                  label={u.role.toUpperCase()}
                  size="small"
                  color={u.role === 'admin' ? 'primary' : 'secondary'}
                  variant="outlined"
                />
              </Button>
            ))}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
