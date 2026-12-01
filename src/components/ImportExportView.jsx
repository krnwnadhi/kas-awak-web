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
} from '@mui/material';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import DownloadIcon from '@mui/icons-material/Download';
import { useFinance } from '../context/FinanceContext';
import { parseAwakExcelFile, exportToExcel } from '../utils/excelHelper';

export default function ImportExportView() {
  const { transactions, allWallets, investments, eventExpenses, importParsedExcelData } = useFinance();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const parsed = await parseAwakExcelFile(file);
      await importParsedExcelData(parsed);
      setResult(parsed.summary);
    } catch (err) {
      setError(`Gagal membaca file Excel: ${err.message}`);
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5">Import & Export Excel</Typography>
        <Typography variant="body2" color="text.secondary">
          Migrasi data lama dari Excel atau unduh laporan bersih untuk arsip pribadi.
        </Typography>
      </Box>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="h6" mb={1}>
                1. Import dari Excel (.xlsx)
              </Typography>
              <Typography variant="body2" color="text.secondary" mb={2.5}>
                Unggah file <strong>Pemasukan & Pengeluaran AWAK.xlsx</strong>. Sistem otomatis membaca
                seluruh sheet, menyeragamkan nama dompet, serta mengelompokkan kategori dan investasi.
              </Typography>

              <Box
                sx={{
                  border: '1.5px dashed',
                  borderColor: 'divider',
                  borderRadius: 2.5,
                  p: 4,
                  textAlign: 'center',
                  bgcolor: 'action.hover',
                  transition: 'border-color 180ms ease',
                  '&:hover': { borderColor: 'text.secondary' },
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
                  <Typography variant="body2" color="text.secondary">Total Transaksi</Typography>
                  <Typography className="font-mono-num" variant="body2" fontWeight={600}>{transactions.length}</Typography>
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
                color="inherit"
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
    </Stack>
  );
}
