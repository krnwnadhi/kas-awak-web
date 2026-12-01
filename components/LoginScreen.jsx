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
  IconButton,
  InputAdornment,
  Tooltip,
} from '@mui/material';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import CloudDoneIcon from '@mui/icons-material/CloudDone';
import LaptopMacIcon from '@mui/icons-material/LaptopMac';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { useFinance } from '../context/FinanceContext';
import { useThemeMode } from '../context/ThemeModeContext';
import { ALLOW_QUICK_LOGIN, IS_PRODUCTION, APP_ENV } from '../config/env';

export default function LoginScreen() {
  const { users, loginQuick, loginSupabase, isSupabaseConfigured } = useFinance();
  const { mode, toggleMode } = useThemeMode();

  const [email, setEmail] = useState(IS_PRODUCTION ? '' : 'adhi@adhikurniawan.my.id');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (IS_PRODUCTION && !isSupabaseConfigured) {
      setError('Konfigurasi Supabase belum terpasang di Production Environment Variables.');
      return;
    }

    if (!isSupabaseConfigured && ALLOW_QUICK_LOGIN) {
      const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (found) {
        loginQuick(found);
      } else {
        setError('Email tidak ditemukan di daftar user lokal.');
      }
      return;
    }

    if (!password) {
      setError('Silakan masukkan password akun Anda.');
      return;
    }

    setLoading(true);
    try {
      await loginSupabase(email.trim(), password);
    } catch (err) {
      setError(
        err.message === 'Invalid login credentials'
          ? 'Email atau password salah. Silakan coba lagi.'
          : err.message || 'Gagal login ke Supabase.'
      );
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
        position: 'relative',
        background:
          mode === 'dark'
            ? 'linear-gradient(135deg, #0f172a 0%, #134e4a 100%)'
            : 'linear-gradient(135deg, #0f766e 0%, #1e3a8a 100%)',
      }}
    >
      <Tooltip title={mode === 'dark' ? 'Ubah ke Mode Terang' : 'Ubah ke Mode Gelap'}>
        <IconButton
          onClick={toggleMode}
          sx={{
            position: 'absolute',
            top: 16,
            right: 16,
            color: '#fff',
            bgcolor: 'rgba(255,255,255,0.14)',
            '&:hover': { bgcolor: 'rgba(255,255,255,0.24)' },
          }}
        >
          {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
        </IconButton>
      </Tooltip>

      <Card sx={{ maxWidth: 430, width: '100%', p: 1, borderRadius: 4 }}>
        <CardContent>
          <Stack alignItems="center" spacing={1} mb={3}>
            <Avatar sx={{ bgcolor: 'primary.main', width: 56, height: 56 }}>
              <AccountBalanceWalletIcon fontSize="large" />
            </Avatar>
            <Typography variant="h5">Kas AWAK</Typography>
            <Typography variant="body2" color="text.secondary" textAlign="center">
              Keuangan Rumah Tangga Adhi & Atikah
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" justifyContent="center">
              <Chip
                size="small"
                icon={isSupabaseConfigured ? <CloudDoneIcon /> : <LaptopMacIcon />}
                label={isSupabaseConfigured ? 'Supabase Cloud' : 'Mode Lokal'}
                color={isSupabaseConfigured ? 'success' : 'default'}
                variant="outlined"
              />
              {!IS_PRODUCTION && (
                <Chip
                  size="small"
                  label={`ENV: ${APP_ENV.toUpperCase()}`}
                  color="warning"
                  variant="filled"
                />
              )}
            </Stack>
          </Stack>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit}>
            <Stack spacing={2}>
              <TextField
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                fullWidth
                size="small"
                placeholder="nama@email.com"
                autoComplete="email"
                required
              />
              <TextField
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                fullWidth
                size="small"
                autoComplete="current-password"
                required={IS_PRODUCTION || isSupabaseConfigured}
                placeholder="Masukkan password"
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          edge="end"
                          onClick={() => setShowPassword((prev) => !prev)}
                        >
                          {showPassword ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />
              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={loading}
                startIcon={<LockOutlinedIcon />}
              >
                {loading ? 'Memverifikasi...' : 'Masuk dengan Email'}
              </Button>
            </Stack>
          </form>

          {/* Akses cepat HANYA muncul di environment Development / Preview */}
          {ALLOW_QUICK_LOGIN && (
            <>
              <Divider sx={{ my: 3 }}>
                <Typography variant="caption" color="text.secondary">
                  DEV ONLY — MASUK CEPAT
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
                      borderColor: 'divider',
                      color: 'text.primary',
                    }}
                  >
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Avatar
                        sx={{
                          width: 30,
                          height: 30,
                          bgcolor: u.role === 'admin' ? 'primary.main' : 'secondary.main',
                          fontSize: 14,
                        }}
                      >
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
            </>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
