import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    CircularProgress,
    Divider,
    Grid,
    Stack,
    Typography,
} from "@mui/material";
import React, { useState } from "react";
import { exportToExcel, parseAwakExcelFile } from "../utils/excelHelper";

import DownloadIcon from "@mui/icons-material/Download";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import { useFinance } from "../context/FinanceContext";

export default function ImportExportView() {
    const {
        transactions,
        allWallets,
        investments,
        eventExpenses,
        importParsedExcelData,
    } = useFinance();
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");

    const handleFileUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setLoading(true);
        setError("");
        setResult(null);
        try {
            const parsed = await parseAwakExcelFile(file);
            await importParsedExcelData(parsed);
            setResult(parsed.summary);
        } catch (err) {
            setError(`Gagal membaca file Excel: ${err.message}`);
        } finally {
            setLoading(false);
            e.target.value = "";
        }
    };

    return (
        <Stack spacing={3}>
            <Typography variant="h5">Import & Export Excel (.xlsx)</Typography>

            <Grid container spacing={2.5}>
                <Grid size={{ xs: 12, md: 6 }}>
                    <Card sx={{ height: "100%" }}>
                        <CardContent>
                            <Typography variant="h6" mb={1}>
                                1. Import dari Excel Lama Anda
                            </Typography>
                            <Typography
                                variant="body2"
                                color="text.secondary"
                                mb={2}
                            >
                                Unggah file{" "}
                                <strong>
                                    Pemasukan & Pengeluaran AWAK.xlsx
                                </strong>
                                . Sistem akan otomatis membaca seluruh sheet
                                (2023–2026, Adhi, Kompek UI, UPI), menyeragamkan
                                nama dompet, serta mengelompokkan kategori dan
                                investasi.
                            </Typography>

                            <Box
                                sx={{
                                    border: "2px dashed",
                                    borderColor: "divider",
                                    borderRadius: 3,
                                    p: 4,
                                    textAlign: "center",
                                    bgcolor: "action.hover",
                                }}
                            >
                                <Button
                                    component="label"
                                    variant="contained"
                                    size="large"
                                    startIcon={
                                        loading ? (
                                            <CircularProgress
                                                size={18}
                                                color="inherit"
                                            />
                                        ) : (
                                            <UploadFileIcon />
                                        )
                                    }
                                    disabled={loading}
                                >
                                    {loading
                                        ? "Memproses Excel..."
                                        : "Pilih File Excel (.xlsx)"}
                                    <input
                                        type="file"
                                        hidden
                                        accept=".xlsx,.xls"
                                        onChange={handleFileUpload}
                                    />
                                </Button>
                                <Typography
                                    variant="caption"
                                    display="block"
                                    color="text.secondary"
                                    mt={1.5}
                                >
                                    Mendukung format .xlsx langsung tanpa perlu
                                    ubah struktur tabel
                                </Typography>
                            </Box>

                            {result && (
                                <Alert severity="success" sx={{ mt: 2 }}>
                                    Berhasil mengimpor{" "}
                                    <strong>{result.txCount} transaksi</strong>,{" "}
                                    <strong>
                                        {result.invCount} catatan investasi
                                    </strong>
                                    , dan{" "}
                                    <strong>
                                        {result.eventCount} biaya kegiatan
                                    </strong>{" "}
                                    dari {result.sheetCount} sheet!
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
                    <Card sx={{ height: "100%" }}>
                        <CardContent>
                            <Typography variant="h6" mb={1}>
                                2. Export Laporan ke Excel (.xlsx)
                            </Typography>
                            <Typography
                                variant="body2"
                                color="text.secondary"
                                mb={2}
                            >
                                Unduh seluruh data terbaru dalam bentuk file
                                Excel bersih dengan 4 sheet terstruktur (
                                <strong>
                                    Transaksi, Dompet, Investasi, Kegiatan
                                </strong>
                                ).
                            </Typography>
                            <Divider sx={{ my: 2 }} />
                            <Stack spacing={1} mb={3}>
                                <Typography variant="body2">
                                    • Total Transaksi siap ekspor:{" "}
                                    <strong>{transactions.length}</strong>
                                </Typography>
                                <Typography variant="body2">
                                    • Total Dompet:{" "}
                                    <strong>{allWallets.length}</strong>
                                </Typography>
                                <Typography variant="body2">
                                    • Total Catatan Investasi:{" "}
                                    <strong>{investments.length}</strong>
                                </Typography>
                                <Typography variant="body2">
                                    • Total Biaya Kegiatan:{" "}
                                    <strong>{eventExpenses.length}</strong>
                                </Typography>
                            </Stack>
                            <Button
                                variant="outlined"
                                size="large"
                                fullWidth
                                startIcon={<DownloadIcon />}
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
