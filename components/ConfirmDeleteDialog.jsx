import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
  Stack,
  Box,
  Typography,
} from '@mui/material';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';

export default function ConfirmDeleteDialog({
  open,
  title = 'Konfirmasi Hapus Data',
  itemLabel,
  itemDetail,
  onCancel,
  onConfirm,
}) {
  return (
    <Dialog open={open} onClose={onCancel} maxWidth="xs" fullWidth>
      <DialogTitle>
        <Stack direction="row" spacing={1.2} alignItems="center">
          <WarningAmberRoundedIcon color="error" />
          <span>{title}</span>
        </Stack>
      </DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ mb: 1.5 }}>
          Apakah Anda yakin ingin menghapus data ini?
        </DialogContentText>
        {itemLabel && (
          <Box
            sx={{
              p: 1.5,
              borderRadius: 2,
              bgcolor: 'action.hover',
              border: '1px solid',
              borderColor: 'divider',
            }}
          >
            <Typography variant="subtitle2" fontWeight={700}>
              {itemLabel}
            </Typography>
            {itemDetail && (
              <Typography variant="caption" color="text.secondary">
                {itemDetail}
              </Typography>
            )}
          </Box>
        )}
        <Typography variant="caption" color="text.secondary" display="block" mt={1.5}>
          Tenang, setelah dihapus Anda tetap memiliki tombol <strong>UNDO</strong> selama 7 detik jika salah klik.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onCancel} variant="outlined" color="inherit">
          Batal
        </Button>
        <Button onClick={onConfirm} variant="contained" color="error">
          Ya, Hapus
        </Button>
      </DialogActions>
    </Dialog>
  );
}
