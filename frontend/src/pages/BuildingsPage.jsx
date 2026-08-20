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
import { useTranslation } from 'react-i18next';
import api, { errorMessage } from '../api/client';

export default function BuildingsPage() {
  const { t } = useTranslation();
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
        {t('buildings.title')}
      </Typography>

      {error && <Alert severity="error">{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{t('buildings.code')}</TableCell>
              <TableCell>{t('buildings.name')}</TableCell>
              <TableCell>{t('buildings.address')}</TableCell>
              <TableCell align="right">{t('buildings.floorCount')}</TableCell>
              <TableCell align="right">{t('buildings.apartmentCount')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {buildings.map((building) => (
              <TableRow key={building.id} hover>
                <TableCell>{building.code}</TableCell>
                <TableCell>{building.name}</TableCell>
                <TableCell>{building.address}</TableCell>
                <TableCell align="right">{building.numberOfFloors}</TableCell>
                <TableCell align="right">{building.apartmentCount}</TableCell>
              </TableRow>
            ))}
            {buildings.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  {t('common.noData')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  );
}
