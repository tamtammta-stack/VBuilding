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
import api, { errorMessage } from '../api/client';

/**
 * Dialog nhập Excel dùng chung cho căn hộ và cư dân.
 * kind: 'apartments' | 'residents'
 */
export default function ImportDialog({ open, onClose, buildingId, kind, title, onDone }) {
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
      link.download = kind === 'apartments' ? 'mau-can-ho.xlsx' : 'mau-cu-dan.xlsx';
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
      setError('Chưa chọn file.');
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

  return (
    <Dialog
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle>{title}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Tải file mẫu, điền dữ liệu rồi tải lên. Dòng lỗi sẽ được liệt kê, các dòng hợp lệ vẫn
            được lưu.
          </Typography>

          <Button startIcon={<DownloadIcon />} onClick={downloadTemplate} sx={{ alignSelf: 'flex-start' }}>
            Tải file mẫu
          </Button>

          <Button variant="outlined" component="label" sx={{ alignSelf: 'flex-start' }}>
            {file ? file.name : 'Chọn file .xlsx'}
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
              Đã xử lý {result.totalRows} dòng: thành công {result.successCount}, bỏ qua{' '}
              {result.skippedCount}, lỗi {result.errors.length}.
            </Alert>
          )}

          {result?.errors?.length > 0 && (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell width={80}>Dòng</TableCell>
                  <TableCell>Lỗi</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {result.errors.map((e) => (
                  <TableRow key={e.row}>
                    <TableCell>{e.row}</TableCell>
                    <TableCell>{e.message}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button
          onClick={() => {
            reset();
            onClose();
          }}
        >
          Đóng
        </Button>
        <Button variant="contained" onClick={upload} disabled={uploading || !buildingId}>
          {uploading ? 'Đang tải lên...' : 'Tải lên'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
