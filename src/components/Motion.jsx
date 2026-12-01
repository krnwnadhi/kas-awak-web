import React from 'react';
import { Box } from '@mui/material';

/**
 * Transisi halus saat berpindah halaman/tab
 */
export function PageTransition({ pageKey, children }) {
  return (
    <Box key={pageKey} className="animate-page">
      {children}
    </Box>
  );
}

/**
 * Animasi masuk berurutan (stagger) untuk kartu/KPI agar terasa hidup tapi tidak berlebihan
 */
export function StaggerItem({ index = 0, children, sx = {} }) {
  return (
    <Box
      className="animate-stagger"
      sx={{
        animationDelay: `${Math.min(index * 55, 330)}ms`,
        height: '100%',
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}
