import React, { useState } from 'react';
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
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import EventNoteIcon from '@mui/icons-material/EventNote';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import GroupIcon from '@mui/icons-material/Group';
import LogoutIcon from '@mui/icons-material/Logout';
import BoltIcon from '@mui/icons-material/Bolt';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import { useFinance } from '../context/FinanceContext';

const DRAWER_WIDTH = 250;

export default function LayoutShell({ activeTab, onChangeTab, children }) {
  const { currentUser, logout, triggerKeepAlive, lastPing, isSupabaseConfigured } = useFinance();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pinging, setPinging] = useState(false);
  const [snack, setSnack] = useState({ open: false, severity: 'success', msg: '' });

  const isAdmin = currentUser?.role === 'admin';

  const navItems = [
    { key: 'dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
    { key: 'transactions', label: 'Buku Kas & Transaksi', icon: <ReceiptLongIcon /> },
    ...(isAdmin
      ? [
          { key: 'investments', label: 'Investasi & Aset', icon: <TrendingUpIcon /> },
          { key: 'events', label: 'Kegiatan & Reimburse', icon: <EventNoteIcon /> },
          { key: 'import-export', label: 'Import / Export Excel', icon: <UploadFileIcon /> },
          { key: 'users', label: 'Akun & Dompet', icon: <GroupIcon /> },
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
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Toolbar sx={{ gap: 1.5 }}>
        <Avatar sx={{ bgcolor: 'primary.main', width: 36, height: 36 }}>
          <AccountBalanceWalletIcon fontSize="small" />
        </Avatar>
        <Box>
          <Typography variant="subtitle1" fontWeight={800} lineHeight={1.1}>
            Kas AWAK
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Adhi & Atikah
          </Typography>
        </Box>
      </Toolbar>
      <Divider />
      <List sx={{ px: 1.5, py: 2, flexGrow: 1 }}>
        {navItems.map((item) => {
          const selected = activeTab === item.key;
          return (
            <ListItem key={item.key} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                selected={selected}
                onClick={() => {
                  onChangeTab(item.key);
                  setMobileOpen(false);
                }}
                sx={{
                  borderRadius: 2.5,
                  '&.Mui-selected': {
                    bgcolor: 'primary.main',
                    color: '#fff',
                    '& .MuiListItemIcon-root': { color: '#fff' },
                    '&:hover': { bgcolor: 'primary.dark' },
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 38 }}>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 14, fontWeight: 600 }} />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>
      <Divider />
      <Box sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 1.5 }}>
          <Avatar sx={{ width: 34, height: 34, bgcolor: 'secondary.main', fontSize: 14 }}>
            {currentUser?.avatar || 'U'}
          </Avatar>
          <Box sx={{ overflow: 'hidden' }}>
            <Typography variant="body2" fontWeight={700} noWrap>
              {currentUser?.name}
            </Typography>
            <Chip
              size="small"
              label={currentUser?.role?.toUpperCase()}
              sx={{ height: 18, fontSize: 10 }}
              color={isAdmin ? 'primary' : 'secondary'}
            />
          </Box>
        </Box>
        <Button
          fullWidth
          variant="outlined"
          color="inherit"
          size="small"
          startIcon={<LogoutIcon />}
          onClick={logout}
        >
          Keluar / Ganti Akun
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
          bgcolor: 'background.paper',
          color: 'text.primary',
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between', gap: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconButton
              color="inherit"
              edge="start"
              onClick={() => setMobileOpen(!mobileOpen)}
              sx={{ display: { md: 'none' } }}
            >
              <MenuIcon />
            </IconButton>
            <Typography variant="h6" noWrap>
              {navItems.find((n) => n.key === activeTab)?.label || 'Dashboard'}
            </Typography>
          </Box>

          {/* 1-Klik Keep-Alive Supabase agar tidak auto-pause */}
          <Tooltip
            title={
              lastPing
                ? `Ping terakhir: ${new Date(lastPing).toLocaleString('id-ID')}. Klik untuk menjaga Supabase tetap aktif.`
                : 'Klik 1x untuk ping Supabase agar tidak auto-pause (juga berjalan otomatis tiap 3 hari via Vercel Cron).'
            }
          >
            <Button
              variant="outlined"
              size="small"
              color={isSupabaseConfigured ? 'success' : 'primary'}
              startIcon={pinging ? <CircularProgress size={14} /> : <BoltIcon />}
              onClick={handleKeepAlive}
              disabled={pinging}
              sx={{ whiteSpace: 'nowrap' }}
            >
              {pinging ? 'Ping...' : isSupabaseConfigured ? 'Keep-Alive DB' : 'Mode Lokal'}
            </Button>
          </Tooltip>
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
            '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box', borderRight: '1px solid #e2e8f0' },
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
          p: { xs: 2, md: 3 },
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          mt: 8,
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
    </Box>
  );
}
