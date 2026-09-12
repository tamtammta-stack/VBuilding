import DownloadIcon from '@mui/icons-material/Download';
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
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IMPORT_KIND, errorMessage, importsApi } from '../api';

/**
 * Excel import dialog shared by the apartment and resident screens.
 * `kind` is one of `IMPORT_KIND`, which is also the path segment the endpoints use.
 */
export default function ImportDialog({ open, onClose, buildingId, kind, onDone }) {
  const { t } = useTranslation();
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [isUploading, setUploading] = useState(false);

  async function handleDownloadTemplate() {
    try {
      await importsApi.downloadTemplate(kind);
    } catch (downloadError) {
      setError(errorMessage(downloadError));
    }
  }

  function handleChooseFile(event) {
    setFile(event.target.files?.[0] ?? null);
    // The previous report describes the previous file, so it must not outlive it.
    setResult(null);
  }

  async function handleUpload() {
    if (!file) {
      setError(t('import.chooseFile'));
      return;
    }

    setUploading(true);
    setError('');
    try {
      setResult(await importsApi.upload(kind, buildingId, file));
      onDone?.();
    } catch (uploadError) {
      setError(errorMessage(uploadError));
    } finally {
      setUploading(false);
    }
  }

  function handleClose() {
    setFile(null);
    setResult(null);
    setError('');
    onClose();
  }

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
      <DialogTitle>
        {kind === IMPORT_KIND.apartments
          ? t('import.apartmentsTitle')
          : t('import.residentsTitle')}
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            {t('import.hint')}
          </Typography>

          <Button
            startIcon={<DownloadIcon />}
            onClick={handleDownloadTemplate}
            sx={{ alignSelf: 'flex-start' }}
          >
            {t('import.downloadTemplate')}
          </Button>

          <Button variant="outlined" component="label" sx={{ alignSelf: 'flex-start' }}>
            {file ? file.name : t('import.chooseFile')}
            <input hidden type="file" accept=".xlsx,.xlsm" onChange={handleChooseFile} />
          </Button>

          {error && <Alert severity="error">{error}</Alert>}

          {result && <ImportResult result={result} />}
        </Stack>
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose}>{t('common.close')}</Button>
        <Button variant="contained" onClick={handleUpload} disabled={isUploading || !buildingId}>
          {isUploading ? t('import.uploading') : t('import.upload')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/** What the server made of the sheet: one summary line, then a row per rejected line. */
function ImportResult({ result }) {
  const { t } = useTranslation();
  const rowErrors = result.errors ?? [];

  return (
    <>
      <Alert severity={rowErrors.length > 0 ? 'warning' : 'success'}>
        {t('import.result', {
          total: result.totalRows,
          success: result.successCount,
          skipped: result.skippedCount,
          errors: rowErrors.length,
        })}
      </Alert>

      {rowErrors.length > 0 && (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell width={80}>{t('import.row')}</TableCell>
              <TableCell>{t('import.error')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rowErrors.map((rowError) => (
              <TableRow key={rowError.row}>
                <TableCell>{rowError.row}</TableCell>
                <TableCell>{rowError.message}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </>
  );
}
