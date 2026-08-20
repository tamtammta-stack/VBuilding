import {
  Alert,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import api, { errorMessage } from '../api/client';

export default function BuildingsPage() {
  const [buildings, setBuildings] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/api/app/building')
      .then(({ data }) => setBuildings(data.items ?? []))
      .catch((e) => setError(errorMessage(e)));
  }, []);

  return (
    <Stack spacing={2}>
      <Typography variant="h5" fontWeight={700}>
        Tòa nhà
      </Typography>

      {error && <Alert severity="error">{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Mã</TableCell>
              <TableCell>Tên tòa nhà</TableCell>
              <TableCell>Địa chỉ</TableCell>
              <TableCell align="right">Số tầng</TableCell>
              <TableCell align="right">Số căn hộ</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {buildings.map((b) => (
              <TableRow key={b.id} hover>
                <TableCell>{b.code}</TableCell>
                <TableCell>{b.name}</TableCell>
                <TableCell>{b.address}</TableCell>
                <TableCell align="right">{b.numberOfFloors}</TableCell>
                <TableCell align="right">{b.apartmentCount}</TableCell>
              </TableRow>
            ))}
            {buildings.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  Không có dữ liệu
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  );
}
