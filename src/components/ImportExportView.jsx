import React, { useState } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Alert,
  Box,
  Grid,
  Divider,
  CircularProgress,
  Checkbox,
  FormControlLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
} from '@mui/material';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import DownloadIcon from '@mui/icons-material/Download';
import DeleteIcon from '@mui/icons-material/Delete';
import WarningIcon from '@mui/icons-material/Warning';
import { useFinance } from '../context/FinanceContext';
import { parseAwakExcelFile, exportToExcel } from '../utils/excelHelper';

export default function ImportExportView() {
  const {
    transactions,
    allWallets,
    investments,
    eventExpenses,
    importParsedExcelData,
    clearImportedData,
    clearAllFinancialData,
  } = useFinance();

  const [loading, setLoading] = useState(false);
  const [replaceFirst, setReplaceFirst] = useState(true);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  // Dialog konfirmasi hapus massal
  const [resetMode, setResetMode] = useState(null); // 'imported' | 'all'
  const [confirmText, setConfirmText] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  const importedCount = transactions.filter((t) => !t.id?.startsWith('tx-user-')).length;
  const manualCount = transactions.length - importedCount;

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const parsed = await parseAwakExcelFile(file);
      await importParsedExcelData(parsed, { replaceImportedFirst: replaceFirst });
      setResult(parsed.summary);
    } catch (err) {
      setError(`Gagal membaca file Excel: ${err.message}`);
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  const handleConfirmReset = async () => {
    if (confirmText.trim().toUpperCase() !== 'HAPUS') return;
    setResetLoading(true);
    try {
      if (resetMode === 'imported') {
        await clearImportedData();
        setResult(null);
      } else if (resetMode === 'all') {
        await clearAllFinancialData();
        setResult(null);
      }
      setResetMode(null);
      setConfirmText('');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5">Import & Export Excel</Typography>
        <Typography variant="body2" color="text.secondary">
          Migrasi data lama dari Excel, unduh arsip laporan, atau bersihkan data import jika terjadi kesalahan.
        </Typography>
      </Box>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="h6" mb={1}>
                1. Import dari Excel (.xlsx)
              </Typography>
              <Typography variant="body2" color="text.secondary" mb={2}>
                Unggah file <strong>Pemasukan & Pengeluaran AWAK.xlsx</strong>. Cukup dilakukan sekali di awal.
                Jika file direvisi lalu diunggah ulang, aktifkan opsi di bawah agar data lama tidak menjadi ganda (double).
              </Typography>

              <FormControlLabel
                sx={{ mb: 1.5 }}
                control={
                  <Checkbox
                    size="small"
                    checked={replaceFirst}
                    onChange={(e) => setReplaceFirst(e.target.checked)}
                  />
                }
                label={
                  <Typography variant="caption" color="text.secondary">
                    Ganti data hasil import Excel sebelumnya (cegah data ganda; transaksi manual di web tetap aman)
                  </Typography>
                }
              />

              <Box
                sx={{
                  border: '1.5px dashed',
                  borderColor: 'divider',
                  borderRadius: 2.5,
                  p: 3.5,
                  textAlign: 'center',
                  bgcolor: 'action.hover',
                  transition: 'border-color 180ms ease',
                  '&:hover': { borderColor: 'primary.main' },
                }}
              >
                <Button
                  component="label"
                  variant="contained"
                  startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <UploadFileIcon fontSize="small" />}
                  disabled={loading}
                >
                  {loading ? 'Memproses Excel...' : 'Pilih File Excel (.xlsx)'}
                  <input type="file" hidden accept=".xlsx,.xls" onChange={handleFileUpload} />
                </Button>
                <Typography variant="caption" display="block" color="text.secondary" mt={1.5}>
                  Mendukung format .xlsx langsung tanpa ubah struktur tabel
                </Typography>
              </Box>

              {result && (
                <Alert severity="success" sx={{ mt: 2 }}>
                  Berhasil mengimpor <strong>{result.txCount} transaksi</strong>,{' '}
                  <strong>{result.invCount} catatan investasi</strong>, dan{' '}
                  <strong>{result.eventCount} biaya kegiatan</strong> dari {result.sheetCount} sheet.
                </Alert>
              )}
              {error && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  {error}
                </Alert>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="h6" mb={1}>
                2. Export Laporan (.xlsx)
              </Typography>
              <Typography variant="body2" color="text.secondary" mb={2}>
                Unduh seluruh data terbaru dalam bentuk Excel bersih dengan 4 sheet terstruktur
                (Transaksi, Dompet, Investasi, Kegiatan).
              </Typography>
              <Divider sx={{ my: 2 }} />
              <Stack spacing={1.2} mb={3}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">Total Transaksi (Import / Manual)</Typography>
                  <Typography className="font-mono-num" variant="body2" fontWeight={600}>
                    {transactions.length} ({importedCount} / {manualCount})
                  </Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">Total Dompet</Typography>
                  <Typography className="font-mono-num" variant="body2" fontWeight={600}>{allWallets.length}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">Catatan Investasi</Typography>
                  <Typography className="font-mono-num" variant="body2" fontWeight={600}>{investments.length}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">Biaya Kegiatan</Typography>
                  <Typography className="font-mono-num" variant="body2" fontWeight={600}>{eventExpenses.length}</Typography>
                </Stack>
              </Stack>
              <Button
                variant="outlined"
                color="primary"
                fullWidth
                startIcon={<DownloadIcon fontSize="small" />}
                onClick={() =>
                  exportToExcel({
                    transactions,
                    wallets: allWallets,
                    investments,
                    eventExpenses,
                  })
                }
              >
                Download Laporan Excel (.xlsx)
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Zona Pembersihan Data (Jika ada kesalahan saat upload pertama kali) */}
      <Card sx={{ borderColor: 'error.main' }}>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction="row" spacing={1} alignItems="center" mb={1}>
            <WarningIcon color="error" fontSize="small" />
            <Typography variant="h6" color="error.main">
              Zona Pembersihan Data (Jika Salah Upload Excel)
            </Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Jika file Excel yang pertama kali Anda unggah ternyata salah atau belum lengkap, Anda bisa
            menghapus data hasil import lalu mengunggah ulang file yang benar.
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <Button
              variant="outlined"
              color="error"
              startIcon={<DeleteIcon fontSize="small" />}
              onClick={() => {
                setResetMode('imported');
                setConfirmText('');
              }}
            >
              Hapus Data Hasil Import Excel ({importedCount} baris)
            </Button>
            <Button
              variant="contained"
              color="error"
              startIcon={<DeleteIcon fontSize="small" />}
              onClick={() => {
                setResetMode('all');
                setConfirmText('');
              }}
            >
              Reset Seluruh Data Transaksi & Investasi
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <Dialog open={Boolean(resetMode)} onClose={() => setResetMode(null)} maxWidth="xs" fullWidth>
        <DialogTitle>
          {resetMode === 'imported' ? 'Hapus Data Hasil Import Excel?' : 'Reset Seluruh Data?'}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" mb={2}>
            {resetMode === 'imported'
              ? `Tindakan ini akan menghapus ${importedCount} transaksi hasil import Excel dari web & Supabase. Transaksi manual yang Anda input di web (${manualCount} baris) tetap aman.`
              : 'Tindakan ini akan mengosongkan SELURUH transaksi, investasi, dan kegiatan di web & Supabase. Pastikan Anda sudah Export backup terlebih dahulu.'}
          </Typography>
          <TextField
            fullWidth
            size="small"
            label='Ketik "HAPUS" untuk konfirmasi'
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setResetMode(null)} color="inherit">Batal</Button>
          <Button
            variant="contained"
            color="error"
            disabled={confirmText.trim().toUpperCase() !== 'HAPUS' || resetLoading}
            onClick={handleConfirmReset}
          >
            {resetLoading ? 'Menghapus...' : 'Konfirmasi Hapus'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
