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
  LinearProgress,
  CircularProgress,
  useTheme,
} from '@mui/material';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import CloudDoneIcon from '@mui/icons-material/CloudDone';
import LaptopMacIcon from '@mui/icons-material/LaptopMac';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import LockIcon from '@mui/icons-material/Lock';
import { useFinance } from '../context/FinanceContext';
import { useThemeMode } from '../context/ThemeModeContext';
import { ALLOW_QUICK_LOGIN, IS_PRODUCTION, APP_ENV } from '../config/env';

export default function LoginScreen() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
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
          ? 'Email atau password salah. Silakan periksa kembali.'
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
        p: 2.5,
        position: 'relative',
        bgcolor: 'background.default',
        backgroundImage: isDark
          ? 'radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)'
          : 'radial-gradient(rgba(15, 23, 42, 0.06) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      <Tooltip title={mode === 'dark' ? 'Mode Terang' : 'Mode Gelap'}>
        <IconButton
          onClick={toggleMode}
          size="small"
          sx={{
            position: 'absolute',
            top: 20,
            right: 20,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
          }}
        >
          {mode === 'dark' ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
        </IconButton>
      </Tooltip>

      <Card
        className="animate-card-in"
        sx={{
          maxWidth: 420,
          width: '100%',
          borderRadius: '16px',
          overflow: 'hidden',
          boxShadow: isDark
            ? '0 24px 48px -12px rgba(0, 0, 0, 0.6)'
            : '0 20px 40px -15px rgba(15, 23, 42, 0.08)',
        }}
      >
        {/* Top Loading Bar halus saat verifikasi */}
        <Box sx={{ height: 3, width: '100%' }}>
          {loading && <LinearProgress color="primary" sx={{ height: 3 }} />}
        </Box>

        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          {/* Header Proporsional & Simetris */}
          <Stack alignItems="center" spacing={1} sx={{ mb: 3.5 }}>
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                mb: 0.5,
              }}
            >
              <AccountBalanceWalletIcon />
            </Box>

            <Typography variant="h5" fontWeight={800} textAlign="center">
              Kas AWAK
            </Typography>
            <Typography variant="body2" color="text.secondary" textAlign="center">
              Masuk untuk mengelola keuangan rumah tangga
            </Typography>

            <Stack direction="row" spacing={1} sx={{ pt: 0.8 }}>
              <Chip
                size="small"
                icon={isSupabaseConfigured ? <CloudDoneIcon sx={{ fontSize: 15 }} /> : <LaptopMacIcon sx={{ fontSize: 15 }} />}
                label={isSupabaseConfigured ? 'Cloud Sync Aktif' : 'Mode Lokal'}
                color={isSupabaseConfigured ? 'success' : 'default'}
                variant="outlined"
                sx={{ fontSize: 11.5, height: 26, px: 0.5 }}
              />
              {!IS_PRODUCTION && (
                <Chip
                  size="small"
                  label={APP_ENV.toUpperCase()}
                  color="warning"
                  variant="outlined"
                  sx={{ fontSize: 11, height: 26 }}
                />
              )}
            </Stack>
          </Stack>

          <Divider sx={{ mb: 3 }} />

          {error && (
            <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2 }}>
              {error}
            </Alert>
          )}

          {/* Form dengan Label di atas Input — 100% bebas tumpang tindih saat autofill browser */}
          <form onSubmit={handleSubmit}>
            <Stack spacing={2.2}>
              <Box>
                <Typography variant="caption" fontWeight={600} color="text.secondary" display="block" mb={0.6}>
                  Alamat Email
                </Typography>
                <TextField
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  fullWidth
                  size="small"
                  placeholder="nama@email.com"
                  autoComplete="email"
                  disabled={loading}
                  required
                />
              </Box>

              <Box>
                <Typography variant="caption" fontWeight={600} color="text.secondary" display="block" mb={0.6}>
                  Password
                </Typography>
                <TextField
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  fullWidth
                  size="small"
                  autoComplete="current-password"
                  disabled={loading}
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
                            disabled={loading}
                          >
                            {showPassword ? (
                              <VisibilityOffIcon fontSize="small" />
                            ) : (
                              <VisibilityIcon fontSize="small" />
                            )}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              </Box>

              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={loading}
                startIcon={
                  loading ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <LockIcon sx={{ fontSize: 17 }} />
                  )
                }
                sx={{ py: 1.2, mt: 0.5 }}
              >
                {loading ? 'Memverifikasi akun...' : 'Masuk'}
              </Button>
            </Stack>
          </form>

          {ALLOW_QUICK_LOGIN && (
            <>
              <Divider sx={{ my: 3 }}>
                <Typography variant="caption" color="text.secondary" sx={{ letterSpacing: '0.06em' }}>
                  DEV ONLY
                </Typography>
              </Divider>

              <Stack spacing={1}>
                {users.map((u) => (
                  <Button
                    key={u.id}
                    variant="outlined"
                    onClick={() => loginQuick(u)}
                    sx={{ justifyContent: 'space-between', py: 0.9, color: 'text.primary' }}
                  >
                    <Stack direction="row" spacing={1.2} alignItems="center">
                      <Avatar sx={{ width: 26, height: 26, bgcolor: 'primary.main', color: 'primary.contrastText', fontSize: 12, fontWeight: 700 }}>
                        {u.avatar}
                      </Avatar>
                      <Box textAlign="left">
                        <Typography variant="body2" fontWeight={600} lineHeight={1.2}>
                          {u.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {u.email}
                        </Typography>
                      </Box>
                    </Stack>
                    <Chip label={u.role} size="small" variant="outlined" sx={{ height: 20, fontSize: 10 }} />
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
