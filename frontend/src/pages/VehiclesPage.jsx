import {
  Alert,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api, { errorMessage, paging } from '../api/client';
import BuildingFilter from '../components/BuildingFilter';
import { VehicleTypeValues, enumOptions, formatDate } from '../api/enums';
import { P } from '../api/permissions';
import { useAuth } from '../context/AuthContext';

const emptyForm = {
  apartmentId: '',
  residentId: '',
  plateNumber: '',
  type: 0,
  brand: '',
  color: '',
  cardNumber: '',
  registeredAt: '',
  expiredAt: '',
  isActive: true,
  note: '',
};

export default function VehiclesPage() {
  const { t } = useTranslation();
  const { can } = useAuth();

  const [buildingId, setBuildingId] = useState(null);
  const [apartments, setApartments] = useState([]);
  const [residents, setResidents] = useState([]);
  const [filters, setFilters] = useState({ type: '' });
  const [keyword, setKeyword] = useState('');
  const [search, setSearch] = useState('');
  const [data, setData] = useState({ items: [], totalCount: 0 });
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);

  const typeOptions = enumOptions(t, 'vehicleType', VehicleTypeValues);

  const load = useCallback(async () => {
    if (!buildingId) return;
    setError('');
    try {
      const { data: result } = await api.get('/api/app/vehicle', {
        params: {
          BuildingId: buildingId,
          Type: filters.type !== '' ? filters.type : undefined,
          Filter: search || undefined,
          ...paging(page, pageSize),
        },
      });
      setData(result);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [buildingId, filters.type, search, page, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!buildingId) return;
    api
      .get(`/api/app/apartment/lookup/${buildingId}`)
      .then(({ data: result }) => setApartments(result.items ?? []))
      .catch(() => setApartments([]));
  }, [buildingId]);

  // Owner candidates are limited to the residents of the selected apartment.
  useEffect(() => {
    if (!form?.apartmentId) {
      setResidents([]);
      return;
    }
    api
      .get('/api/app/resident', { params: { ApartmentId: form.apartmentId, MaxResultCount: 100 } })
      .then(({ data: result }) => setResidents(result.items ?? []))
      .catch(() => setResidents([]));
  }, [form?.apartmentId]);

  async function save() {
    try {
      const payload = {
        ...form,
        residentId: form.residentId || null,
        registeredAt: form.registeredAt || null,
        expiredAt: form.expiredAt || null,
      };
      if (form.id) await api.put(`/api/app/vehicle/${form.id}`, payload);
      else await api.post('/api/app/vehicle', payload);
      setForm(null);
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function remove(vehicle) {
    if (!window.confirm(t('vehicles.confirmDelete', { plate: vehicle.plateNumber }))) return;
    try {
      await api.delete(`/api/app/vehicle/${vehicle.id}`);
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Stack spacing={2}>
      <Stack direction="row" alignItems="center" spacing={2}>
        <Typography variant="h5" fontWeight={700} sx={{ flexGrow: 1 }}>
          {t('vehicles.title')}
        </Typography>
        {can(P.vehicles.create) && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setForm({ ...emptyForm, apartmentId: apartments[0]?.id ?? '' })}
            disabled={apartments.length === 0}
          >
            {t('vehicles.add')}
          </Button>
        )}
      </Stack>

      <Paper sx={{ p: 2 }}>
        <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
          <BuildingFilter
            value={buildingId}
            onChange={(id) => {
              setBuildingId(id);
              setPage(0);
              setKeyword('');
              setSearch('');
            }}
          />

          <TextField
            select
            size="small"
            label={t('vehicles.type')}
            value={filters.type}
            onChange={(e) => {
              setFilters({ ...filters, type: e.target.value });
              setPage(0);
            }}
            sx={{ minWidth: 170 }}
          >
            <MenuItem value="">{t('common.all')}</MenuItem>
            {typeOptions.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            size="small"
            label={t('common.search')}
            placeholder={t('vehicles.searchPlaceholder')}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              setPage(0);
              setSearch(keyword);
            }}
            sx={{ minWidth: 280 }}
          />
        </Stack>
      </Paper>

      {error && <Alert severity="error">{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{t('vehicles.plateNumber')}</TableCell>
              <TableCell>{t('vehicles.type')}</TableCell>
              <TableCell>{t('vehicles.apartment')}</TableCell>
              <TableCell>{t('vehicles.owner')}</TableCell>
              <TableCell>{t('vehicles.card')}</TableCell>
              <TableCell>{t('vehicles.expiry')}</TableCell>
              <TableCell>{t('common.status')}</TableCell>
              <TableCell align="right">{t('common.actions')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.items.map((vehicle) => (
              <TableRow key={vehicle.id} hover>
                <TableCell>
                  <strong>{vehicle.plateNumber}</strong>
                </TableCell>
                <TableCell>{t(`enums.vehicleType.${vehicle.type}`)}</TableCell>
                <TableCell>{vehicle.apartmentCode}</TableCell>
                <TableCell>{vehicle.residentName ?? t('common.notAvailable')}</TableCell>
                <TableCell>{vehicle.cardNumber ?? t('common.notAvailable')}</TableCell>
                <TableCell>{formatDate(vehicle.expiredAt)}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={vehicle.isActive ? t('vehicles.inUse') : t('vehicles.stopped')}
                    color={vehicle.isActive ? 'success' : 'default'}
                  />
                </TableCell>
                <TableCell align="right">
                  {can(P.vehicles.edit) && (
                    <Tooltip title={t('common.edit')}>
                      <IconButton
                        size="small"
                        onClick={() =>
                          setForm({
                            ...emptyForm,
                            ...vehicle,
                            residentId: vehicle.residentId ?? '',
                            registeredAt: vehicle.registeredAt?.slice(0, 10) ?? '',
                            expiredAt: vehicle.expiredAt?.slice(0, 10) ?? '',
                          })
                        }
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {can(P.vehicles.delete) && (
                    <Tooltip title={t('common.delete')}>
                      <IconButton size="small" color="error" onClick={() => remove(vehicle)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {data.items.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} align="center">
                  {t('common.noData')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        <TablePagination
          component="div"
          count={data.totalCount}
          page={page}
          onPageChange={(_, next) => setPage(next)}
          rowsPerPage={pageSize}
          onRowsPerPageChange={(e) => {
            setPageSize(Number(e.target.value));
            setPage(0);
          }}
          rowsPerPageOptions={[25, 50, 100]}
          labelRowsPerPage={t('common.rowsPerPage')}
        />
      </TableContainer>

      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="sm">
        <DialogTitle>{form?.id ? t('vehicles.edit') : t('vehicles.add')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              select
              label={t('vehicles.apartment')}
              value={form?.apartmentId ?? ''}
              onChange={(e) => setForm({ ...form, apartmentId: e.target.value, residentId: '' })}
              required
            >
              {apartments.map((apartment) => (
                <MenuItem key={apartment.id} value={apartment.id}>
                  {apartment.code} — {apartment.floorName}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label={t('vehicles.owner')}
              helperText={t('vehicles.ownerHint')}
              value={residents.some((r) => r.id === form?.residentId) ? form.residentId : ''}
              onChange={(e) => setForm({ ...form, residentId: e.target.value })}
            >
              <MenuItem value="">{t('vehicles.noOwner')}</MenuItem>
              {residents.map((resident) => (
                <MenuItem key={resident.id} value={resident.id}>
                  {resident.fullName}
                </MenuItem>
              ))}
            </TextField>

            <Stack direction="row" spacing={2}>
              <TextField
                label={t('vehicles.plateNumber')}
                value={form?.plateNumber ?? ''}
                onChange={(e) => setForm({ ...form, plateNumber: e.target.value })}
                required
                fullWidth
              />
              <TextField
                select
                label={t('vehicles.type')}
                value={form?.type ?? 0}
                onChange={(e) => setForm({ ...form, type: Number(e.target.value) })}
                fullWidth
              >
                {typeOptions.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>

            <Stack direction="row" spacing={2}>
              <TextField
                label={t('vehicles.brand')}
                value={form?.brand ?? ''}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                fullWidth
              />
              <TextField
                label={t('vehicles.color')}
                value={form?.color ?? ''}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
                fullWidth
              />
            </Stack>

            <Stack direction="row" spacing={2}>
              <TextField
                label={t('vehicles.cardNumber')}
                value={form?.cardNumber ?? ''}
                onChange={(e) => setForm({ ...form, cardNumber: e.target.value })}
                fullWidth
              />
              <TextField
                label={t('vehicles.expiry')}
                type="date"
                InputLabelProps={{ shrink: true }}
                value={form?.expiredAt ?? ''}
                onChange={(e) => setForm({ ...form, expiredAt: e.target.value })}
                fullWidth
              />
            </Stack>

            <TextField
              label={t('vehicles.note')}
              multiline
              rows={2}
              value={form?.note ?? ''}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
            />

            <FormControlLabel
              control={
                <Checkbox
                  checked={form?.isActive ?? true}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
              }
              label={t('vehicles.inUseLabel')}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={save}>
            {t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
