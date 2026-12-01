import { ALLOW_QUICK_LOGIN, APP_ENV, IS_PRODUCTION } from "../config/env";
import {
    Alert,
    Avatar,
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    Divider,
    IconButton,
    InputAdornment,
    Stack,
    TextField,
    Tooltip,
    Typography,
    useTheme,
} from "@mui/material";
import React, { useState } from "react";

import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import CloudDoneIcon from "@mui/icons-material/CloudDone";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LaptopMacIcon from "@mui/icons-material/LaptopMac";
import LightModeIcon from "@mui/icons-material/LightMode";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import { useFinance } from "../context/FinanceContext";
import { useThemeMode } from "../context/ThemeModeContext";

export default function LoginScreen() {
    const theme = useTheme();
    const isDark = theme.palette.mode === "dark";
    const { users, loginQuick, loginSupabase, isSupabaseConfigured } =
        useFinance();
    const { mode, toggleMode } = useThemeMode();

    const [email, setEmail] = useState(
        IS_PRODUCTION ? "" : "adhi@adhikurniawan.my.id",
    );
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (IS_PRODUCTION && !isSupabaseConfigured) {
            setError(
                "Konfigurasi Supabase belum terpasang di Production Environment Variables.",
            );
            return;
        }

        if (!isSupabaseConfigured && ALLOW_QUICK_LOGIN) {
            const found = users.find(
                (u) => u.email.toLowerCase() === email.toLowerCase(),
            );
            if (found) {
                loginQuick(found);
            } else {
                setError("Email tidak ditemukan di daftar user lokal.");
            }
            return;
        }

        if (!password) {
            setError("Silakan masukkan password akun Anda.");
            return;
        }

        setLoading(true);
        try {
            await loginSupabase(email.trim(), password);
        } catch (err) {
            setError(
                err.message === "Invalid login credentials"
                    ? "Email atau password salah. Silakan coba lagi."
                    : err.message || "Gagal login ke Supabase.",
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box
            sx={{
                minHeight: "100vh",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                p: 2,
                position: "relative",
                bgcolor: "background.default",
                // Subtle architectural dot grid background (minimalis & modern)
                backgroundImage: isDark
                    ? "radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)"
                    : "radial-gradient(rgba(0,0,0,0.06) 1px, transparent 1px)",
                backgroundSize: "24px 24px",
            }}
        >
            <Tooltip title={mode === "dark" ? "Mode Terang" : "Mode Gelap"}>
                <IconButton
                    onClick={toggleMode}
                    size="small"
                    sx={{
                        position: "absolute",
                        top: 20,
                        right: 20,
                        border: "1px solid",
                        borderColor: "divider",
                        bgcolor: "background.paper",
                    }}
                >
                    {mode === "dark" ? (
                        <LightModeIcon fontSize="small" />
                    ) : (
                        <DarkModeIcon fontSize="small" />
                    )}
                </IconButton>
            </Tooltip>

            <Card
                className="animate-card-in"
                sx={{
                    maxWidth: 400,
                    width: "100%",
                    p: 1.5,
                    borderRadius: 3.5,
                    boxShadow: isDark
                        ? "0 24px 48px -12px rgba(0, 0, 0, 0.55)"
                        : "0 20px 40px -15px rgba(0, 0, 0, 0.08)",
                }}
            >
                <CardContent>
                    <Stack alignItems="center" spacing={1} mb={3.5}>
                        <Box
                            sx={{
                                width: 44,
                                height: 44,
                                borderRadius: 2.5,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                bgcolor: "primary.main",
                                color: "primary.contrastText",
                                mb: 0.5,
                            }}
                        >
                            <AccountBalanceWalletIcon fontSize="small" />
                        </Box>
                        <Typography variant="h5" fontWeight={700}>
                            Kas AWAK
                        </Typography>
                        <Typography
                            variant="body2"
                            color="text.secondary"
                            textAlign="center"
                        >
                            Masuk untuk mengelola keuangan rumah tangga
                        </Typography>

                        <Stack direction="row" spacing={1} pt={0.5}>
                            <Chip
                                size="small"
                                icon={
                                    isSupabaseConfigured ? (
                                        <CloudDoneIcon />
                                    ) : (
                                        <LaptopMacIcon />
                                    )
                                }
                                label={
                                    isSupabaseConfigured
                                        ? "Cloud Sync"
                                        : "Lokal"
                                }
                                variant="outlined"
                                sx={{ fontSize: 11, height: 24, margin: 10 }}
                            />
                            {!IS_PRODUCTION && (
                                <Chip
                                    size="small"
                                    label={APP_ENV.toUpperCase()}
                                    color="warning"
                                    variant="outlined"
                                    sx={{ fontSize: 11, height: 24 }}
                                />
                            )}
                        </Stack>
                    </Stack>

                    {error && (
                        <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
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
                                type={showPassword ? "text" : "password"}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                fullWidth
                                size="small"
                                autoComplete="current-password"
                                required={IS_PRODUCTION || isSupabaseConfigured}
                                placeholder="••••••••"
                                slotProps={{
                                    input: {
                                        endAdornment: (
                                            <InputAdornment position="end">
                                                <IconButton
                                                    size="small"
                                                    edge="end"
                                                    onClick={() =>
                                                        setShowPassword(
                                                            (prev) => !prev,
                                                        )
                                                    }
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
                            <Button
                                type="submit"
                                variant="contained"
                                size="large"
                                fullWidth
                                disabled={loading}
                                startIcon={
                                    <LockOutlinedIcon fontSize="small" />
                                }
                                sx={{ py: 1.15 }}
                            >
                                {loading ? "Memverifikasi..." : "Masuk"}
                            </Button>
                        </Stack>
                    </form>

                    {ALLOW_QUICK_LOGIN && (
                        <>
                            <Divider sx={{ my: 3 }}>
                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    sx={{ letterSpacing: "0.06em" }}
                                >
                                    DEV ONLY
                                </Typography>
                            </Divider>

                            <Stack spacing={1}>
                                {users.map((u) => (
                                    <Button
                                        key={u.id}
                                        variant="outlined"
                                        onClick={() => loginQuick(u)}
                                        sx={{
                                            justifyContent: "space-between",
                                            py: 0.9,
                                            color: "text.primary",
                                        }}
                                    >
                                        <Stack
                                            direction="row"
                                            spacing={1.2}
                                            alignItems="center"
                                        >
                                            <Avatar
                                                sx={{
                                                    width: 26,
                                                    height: 26,
                                                    bgcolor: "action.selected",
                                                    color: "text.primary",
                                                    fontSize: 12,
                                                    fontWeight: 700,
                                                }}
                                            >
                                                {u.avatar}
                                            </Avatar>
                                            <Box textAlign="left">
                                                <Typography
                                                    variant="body2"
                                                    fontWeight={600}
                                                    lineHeight={1.2}
                                                >
                                                    {u.name}
                                                </Typography>
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    {u.email}
                                                </Typography>
                                            </Box>
                                        </Stack>
                                        <Chip
                                            label={u.role}
                                            size="small"
                                            variant="outlined"
                                            sx={{ height: 20, fontSize: 10 }}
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
