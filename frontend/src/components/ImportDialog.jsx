import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import api, { errorMessage } from '../api/client';

/**
 * Excel import dialog shared by the apartment and resident screens.
 * kind: 'apartments' | 'residents'
 */
export default function ImportDialog({ open, onClose, buildingId, kind, onDone }) {
  const { t } = useTranslation();
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  function reset() {
    setFile(null);
    setResult(null);
    setError('');
  }

  async function downloadTemplate() {
    try {
      const response = await api.get(`/api/import/${kind}/template`, { responseType: 'blob' });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = kind === 'apartments' ? 'apartments-template.xlsx' : 'residents-template.xlsx';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function upload() {
    if (!file) {
      setError(t('import.chooseFile'));
      return;
    }
    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post(`/api/import/${kind}?buildingId=${buildingId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(data);
      onDone?.();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setUploading(false);
    }
  }

  function handleClose() {
    reset();
    onClose();
  }

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
      <DialogTitle>
        {kind === 'apartments' ? t('import.apartmentsTitle') : t('import.residentsTitle')}
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            {t('import.hint')}
          </Typography>

          <Button
            startIcon={<DownloadIcon />}
            onClick={downloadTemplate}
            sx={{ alignSelf: 'flex-start' }}
          >
            {t('import.downloadTemplate')}
          </Button>

          <Button variant="outlined" component="label" sx={{ alignSelf: 'flex-start' }}>
            {file ? file.name : t('import.chooseFile')}
            <input
              hidden
              type="file"
              accept=".xlsx,.xlsm"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setResult(null);
              }}
            />
          </Button>

          {error && <Alert severity="error">{error}</Alert>}

          {result && (
            <Alert severity={result.errors.length > 0 ? 'warning' : 'success'}>
              {t('import.result', {
                total: result.totalRows,
                success: result.successCount,
                skipped: result.skippedCount,
                errors: result.errors.length,
              })}
            </Alert>
          )}

          {result?.errors?.length > 0 && (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell width={80}>{t('import.row')}</TableCell>
                  <TableCell>{t('import.error')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {result.errors.map((rowError) => (
                  <TableRow key={rowError.row}>
                    <TableCell>{rowError.row}</TableCell>
                    <TableCell>{rowError.message}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>{t('common.close')}</Button>
        <Button variant="contained" onClick={upload} disabled={uploading || !buildingId}>
          {uploading ? t('import.uploading') : t('import.upload')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
