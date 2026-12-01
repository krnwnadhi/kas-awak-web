import React, { useState, useEffect } from 'react';
import {
  AppBar,
  Box,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  Avatar,
  Chip,
  Button,
  Tooltip,
  Snackbar,
  Alert,
  Divider,
  CircularProgress,
  Stack,
  useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import PieChartIcon from '@mui/icons-material/PieChart';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import EventNoteIcon from '@mui/icons-material/EventNote';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import GroupIcon from '@mui/icons-material/Group';
import LogoutIcon from '@mui/icons-material/Logout';
import BoltIcon from '@mui/icons-material/Bolt';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import DownloadIcon from '@mui/icons-material/Download';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import { useFinance } from '../context/FinanceContext';
import { useThemeMode } from '../context/ThemeModeContext';
import { IS_PRODUCTION, APP_ENV } from '../config/env';

const DRAWER_WIDTH = 248;

export default function LayoutShell({ activeTab, onChangeTab, children }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const {
    currentUser,
    logout,
    triggerKeepAlive,
    lastPing,
    isSupabaseConfigured,
    globalToast,
    closeToast,
  } = useFinance();
  const { mode, toggleMode } = useThemeMode();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pinging, setPinging] = useState(false);
  const [snack, setSnack] = useState({ open: false, severity: 'success', msg: '' });
  const [installPrompt, setInstallPrompt] = useState(null);

  // Tangkap event PWA Install (Android / Chrome / Edge)
  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallPWA = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') setInstallPrompt(null);
  };

  const isAdmin = currentUser?.role === 'admin';

  const navItems = [
    { key: 'dashboard', label: 'Ringkasan', icon: <DashboardIcon fontSize="small" /> },
    { key: 'transactions', label: 'Transaksi', icon: <ReceiptLongIcon fontSize="small" /> },
    ...(isAdmin
      ? [
          { key: 'budgets', label: 'Anggaran Bulanan', icon: <PieChartIcon fontSize="small" /> },
          { key: 'investments', label: 'Investasi & Aset', icon: <TrendingUpIcon fontSize="small" /> },
          { key: 'events', label: 'Kegiatan', icon: <EventNoteIcon fontSize="small" /> },
          { key: 'import-export', label: 'Import / Export', icon: <UploadFileIcon fontSize="small" /> },
          { key: 'users', label: 'Akun & Dompet', icon: <GroupIcon fontSize="small" /> },
        ]
      : []),
  ];

  const handleKeepAlive = async () => {
    setPinging(true);
    try {
      const res = await triggerKeepAlive();
      setSnack({ open: true, severity: 'success', msg: res.message });
    } catch (err) {
      setSnack({ open: true, severity: 'error', msg: `Gagal ping Supabase: ${err.message}` });
    } finally {
      setPinging(false);
    }
  };

  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: 'background.paper' }}>
      <Toolbar sx={{ gap: 1.4, px: 2.2 }}>
        <Box
          sx={{
            width: 34,
            height: 34,
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
          }}
        >
          <AccountBalanceWalletIcon sx={{ fontSize: 18 }} />
        </Box>
        <Box>
          <Typography variant="subtitle2" fontWeight={700} lineHeight={1.15}>
            Kas AWAK
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: 11 }}>
            Adhi & Atikah
          </Typography>
        </Box>
      </Toolbar>
      <Divider />

      <List sx={{ px: 1.5, py: 2, flexGrow: 1 }}>
        {navItems.map((item) => {
          const selected = activeTab === item.key;
          return (
            <ListItem key={item.key} disablePadding sx={{ mb: 0.4 }}>
              <ListItemButton
                selected={selected}
                onClick={() => {
                  onChangeTab(item.key);
                  setMobileOpen(false);
                }}
                sx={{
                  borderRadius: 2,
                  py: 0.9,
                  px: 1.4,
                  transition: 'all 150ms ease',
                  color: selected ? 'primary.main' : 'text.secondary',
                  '&.Mui-selected': {
                    bgcolor: isDark ? 'rgba(20, 184, 166, 0.14)' : 'rgba(15, 118, 110, 0.09)',
                    color: 'primary.main',
                    '& .MuiListItemIcon-root': { color: 'primary.main' },
                    '&:hover': {
                      bgcolor: isDark ? 'rgba(20, 184, 166, 0.2)' : 'rgba(15, 118, 110, 0.14)',
                    },
                  },
                  '&:hover': {
                    bgcolor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15, 23, 42, 0.04)',
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 34, color: 'inherit' }}>{item.icon}</ListItemIcon>
                <ListItemText
                  primary={item.label}
                  slotProps={{
                    primary: {
                      fontSize: 13.5,
                      fontWeight: selected ? 700 : 500,
                    },
                  }}
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      {installPrompt && (
        <Box sx={{ px: 1.8, pb: 1.5 }}>
          <Button
            fullWidth
            variant="contained"
            size="small"
            startIcon={<DownloadIcon sx={{ fontSize: 16 }} />}
            onClick={handleInstallPWA}
          >
            Instal di Layar HP
          </Button>
        </Box>
      )}

      <Divider />
      <Box sx={{ p: 1.8 }}>
        <Stack direction="row" spacing={1.2} alignItems="center" mb={1.5}>
          <Avatar
            sx={{
              width: 32,
              height: 32,
              bgcolor: isDark ? 'rgba(20, 184, 166, 0.18)' : 'rgba(15, 118, 110, 0.12)',
              color: 'primary.main',
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            {currentUser?.avatar || 'U'}
          </Avatar>
          <Box sx={{ overflow: 'hidden', flexGrow: 1 }}>
            <Typography variant="body2" fontWeight={600} noWrap lineHeight={1.2}>
              {currentUser?.name}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: 11 }}>
              {currentUser?.role === 'admin' ? 'Admin Keluarga' : currentUser?.role}
            </Typography>
          </Box>
        </Stack>
        <Button
          fullWidth
          variant="outlined"
          color="inherit"
          size="small"
          startIcon={<LogoutIcon sx={{ fontSize: 16 }} />}
          onClick={logout}
          sx={{ color: 'text.secondary', fontSize: 12.5 }}
        >
          Keluar
        </Button>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          ml: { md: `${DRAWER_WIDTH}px` },
          bgcolor: isDark ? 'rgba(9, 9, 11, 0.8)' : 'rgba(248, 250, 252, 0.85)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          color: 'text.primary',
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between', gap: 1, minHeight: { xs: 58, md: 60 } }}>
          <Stack direction="row" alignItems="center" spacing={1.2}>
            <IconButton
              color="inherit"
              edge="start"
              size="small"
              onClick={() => setMobileOpen(!mobileOpen)}
              sx={{ display: { md: 'none' } }}
            >
              <MenuIcon fontSize="small" />
            </IconButton>
            <Typography variant="subtitle1" fontWeight={700} noWrap>
              {navItems.find((n) => n.key === activeTab)?.label || 'Ringkasan'}
            </Typography>
            {!IS_PRODUCTION && (
              <Chip
                label={APP_ENV.toUpperCase()}
                size="small"
                color="warning"
                variant="outlined"
                sx={{ height: 20, fontSize: 10, fontWeight: 700 }}
              />
            )}
          </Stack>

          <Stack direction="row" spacing={1} alignItems="center">
            <Tooltip title={mode === 'dark' ? 'Mode Terang' : 'Mode Gelap'}>
              <IconButton
                onClick={toggleMode}
                color="inherit"
                size="small"
                sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}
              >
                {mode === 'dark' ? (
                  <LightModeIcon sx={{ fontSize: 17 }} />
                ) : (
                  <DarkModeIcon sx={{ fontSize: 17 }} />
                )}
              </IconButton>
            </Tooltip>

            <Tooltip
              title={
                lastPing
                  ? `Ping terakhir: ${new Date(lastPing).toLocaleString('id-ID')}. Klik untuk menjaga Supabase tetap aktif.`
                  : 'Klik 1x untuk ping database Supabase (otomatis juga berjalan tiap 3 hari via Vercel Cron).'
              }
            >
              <Button
                variant="outlined"
                size="small"
                color="inherit"
                startIcon={
                  pinging ? (
                    <CircularProgress size={13} />
                  ) : (
                    <Box
                      className="status-dot-pulse"
                      sx={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        bgcolor: isSupabaseConfigured ? 'success.main' : 'warning.main',
                      }}
                    />
                  )
                }
                endIcon={<BoltIcon sx={{ fontSize: 15, color: 'text.secondary' }} />}
                onClick={handleKeepAlive}
                disabled={pinging}
                sx={{ fontSize: 12.5, py: 0.55, whiteSpace: 'nowrap' }}
              >
                {pinging ? 'Ping...' : isSupabaseConfigured ? 'DB Aktif' : 'Lokal'}
              </Button>
            </Tooltip>
          </Stack>
        </Toolbar>
      </AppBar>

      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' },
          }}
        >
          {drawerContent}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': {
              width: DRAWER_WIDTH,
              boxSizing: 'border-box',
              borderRight: '1px solid',
              borderColor: 'divider',
            },
          }}
          open
        >
          {drawerContent}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, sm: 2.5, md: 3.5 },
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          maxWidth: 1380,
          mx: 'auto',
          mt: 7.5,
        }}
      >
        {children}
      </Box>

      <Snackbar
        open={snack.open}
        autoHideDuration={4000}
        onClose={() => setSnack({ ...snack, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity={snack.severity} variant="filled" onClose={() => setSnack({ ...snack, open: false })}>
          {snack.msg}
        </Alert>
      </Snackbar>

      <Snackbar
        open={globalToast.open}
        autoHideDuration={3500}
        onClose={closeToast}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert severity={globalToast.severity} variant="filled" onClose={closeToast}>
          {globalToast.msg}
        </Alert>
      </Snackbar>
    </Box>
  );
}
