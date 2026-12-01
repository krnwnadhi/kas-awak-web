import { createTheme } from '@mui/material/styles';

export function createAppTheme(mode = 'light') {
  const isDark = mode === 'dark';

  const bgDefault = isDark ? '#09090b' : '#fafafa';
  const bgPaper = isDark ? '#111113' : '#ffffff';
  const borderHairline = isDark ? 'rgba(255, 255, 255, 0.08)' : '#e4e4e7';
  const borderHover = isDark ? 'rgba(255, 255, 255, 0.16)' : '#d4d4d8';
  const textPrimary = isDark ? '#fafafa' : '#09090b';
  const textSecondary = isDark ? '#a1a1aa' : '#71717a';

  return createTheme({
    palette: {
      mode,
      primary: {
        // Tombol utama elegan (monokrom tajam ala Vercel)
        main: isDark ? '#fafafa' : '#18181b',
        contrastText: isDark ? '#09090b' : '#ffffff',
      },
      secondary: {
        // Aksen tunggal (Emerald Teal lembut untuk highlight data)
        main: isDark ? '#2dd4bf' : '#0d9488',
      },
      success: {
        main: isDark ? '#34d399' : '#059669',
      },
      error: {
        main: isDark ? '#f87171' : '#dc2626',
      },
      warning: {
        main: isDark ? '#fbbf24' : '#d97706',
      },
      background: {
        default: bgDefault,
        paper: bgPaper,
      },
      text: {
        primary: textPrimary,
        secondary: textSecondary,
      },
      divider: borderHairline,
    },
    typography: {
      fontFamily:
        '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      h4: { fontWeight: 700, letterSpacing: '-0.03em' },
      h5: { fontWeight: 700, letterSpacing: '-0.025em', fontSize: '1.35rem' },
      h6: { fontWeight: 600, letterSpacing: '-0.015em', fontSize: '1rem' },
      subtitle1: { fontWeight: 600, letterSpacing: '-0.01em' },
      body2: { fontSize: '0.875rem' },
      button: { textTransform: 'none', fontWeight: 600, letterSpacing: '-0.01em' },
    },
    shape: {
      borderRadius: 10,
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: bgDefault,
            color: textPrimary,
          },
        },
      },
      MuiCard: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            backgroundColor: bgPaper,
            border: `1px solid ${borderHairline}`,
            borderRadius: 12,
            transition: 'border-color 180ms ease, transform 180ms ease, box-shadow 180ms ease',
            '&:hover': {
              borderColor: borderHover,
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            borderRadius: 8,
            paddingInline: 14,
            transition: 'all 160ms cubic-bezier(0.16, 1, 0.3, 1)',
            '&:active': {
              transform: 'scale(0.98)',
            },
          },
          outlined: {
            borderColor: borderHairline,
            '&:hover': {
              borderColor: borderHover,
              backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
            },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 6,
            fontWeight: 500,
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: {
            borderBottomColor: borderHairline,
            paddingTop: 11,
            paddingBottom: 11,
          },
          head: {
            fontSize: '0.75rem',
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            color: textSecondary,
            fontWeight: 600,
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: borderHairline,
            },
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: borderHover,
            },
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: 14,
            border: `1px solid ${borderHairline}`,
          },
        },
      },
    },
  });
}
