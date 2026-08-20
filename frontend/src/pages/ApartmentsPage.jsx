import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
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
import UploadFileIcon from '@mui/icons-material/UploadFile';
import ViewListIcon from '@mui/icons-material/ViewList';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api, { errorMessage, paging } from '../api/client';
import BuildingFilter from '../components/BuildingFilter';
import ImportDialog from '../components/ImportDialog';
import { ApartmentStatusColor, ApartmentStatusValues, enumOptions } from '../api/enums';
import { P } from '../api/permissions';
import { useAuth } from '../context/AuthContext';

const emptyForm = { floorId: '', code: '', area: 0, bedroomCount: 1, status: 1 };

export default function ApartmentsPage() {
  const { t } = useTranslation();
  const { can } = useAuth();

  const [buildingId, setBuildingId] = useState(null);
  const [floors, setFloors] = useState([]);
  const [filters, setFilters] = useState({ floorId: '', status: '' });
  // keyword = what the user is typing, search = what was submitted with Enter.
  const [keyword, setKeyword] = useState('');
  const [search, setSearch] = useState('');
  const [data, setData] = useState({ items: [], totalCount: 0 });
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [form, setForm] = useState(null);
  const [detail, setDetail] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [generateForm, setGenerateForm] = useState({
    fromLevel: 1,
    toLevel: 10,
    apartmentsPerFloor: 4,
    codePrefix: 'A',
  });

  const statusOptions = enumOptions(t, 'apartmentStatus', ApartmentStatusValues);

  const load = useCallback(async () => {
    if (!buildingId) return;
    setError('');
    try {
      const { data: result } = await api.get('/api/app/apartment', {
        params: {
          BuildingId: buildingId,
          FloorId: filters.floorId || undefined,
          Status: filters.status !== '' ? filters.status : undefined,
          Filter: search || undefined,
          ...paging(page, pageSize),
        },
      });
      setData(result);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [buildingId, filters.floorId, filters.status, search, page, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!buildingId) return;
    api
      .get('/api/app/floor', { params: { buildingId } })
      .then(({ data: result }) => setFloors(result.items ?? []))
      .catch(() => setFloors([]));
  }, [buildingId]);

  async function save() {
    try {
      const payload = {
        ...form,
        area: Number(form.area) || 0,
        bedroomCount: Number(form.bedroomCount) || 0,
      };
      if (form.id) await api.put(`/api/app/apartment/${form.id}`, payload);
      else await api.post('/api/app/apartment', payload);
      setForm(null);
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function remove(apartment) {
    if (!window.confirm(t('apartments.confirmDelete', { code: apartment.code }))) return;
    try {
      await api.delete(`/api/app/apartment/${apartment.id}`);
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function openDetail(apartment) {
    try {
      const { data: result } = await api.get(`/api/app/apartment/${apartment.id}`);
      setDetail(result);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function generate() {
    try {
      const { data: result } = await api.post('/api/app/floor/generate', {
        buildingId,
        ...generateForm,
        fromLevel: Number(generateForm.fromLevel),
        toLevel: Number(generateForm.toLevel),
        apartmentsPerFloor: Number(generateForm.apartmentsPerFloor),
      });
      setGenerateOpen(false);
      setError('');
      setNotice(
        t('apartments.generateResult', {
          created: result.createdCount,
          skipped: result.skippedCount,
        }),
      );
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Stack spacing={2}>
      <Stack direction="row" alignItems="center" spacing={2} flexWrap="wrap" useFlexGap>
        <Typography variant="h5" fontWeight={700} sx={{ flexGrow: 1 }}>
          {t('apartments.title')}
        </Typography>

        {can(P.apartments.create) && (
          <>
            <Button startIcon={<UploadFileIcon />} onClick={() => setImportOpen(true)}>
              {t('apartments.importExcel')}
            </Button>
            <Button onClick={() => setGenerateOpen(true)}>{t('apartments.generate')}</Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setForm({ ...emptyForm, floorId: floors[0]?.id ?? '' })}
              disabled={floors.length === 0}
            >
              {t('apartments.add')}
            </Button>
          </>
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
            label={t('apartments.floor')}
            value={filters.floorId}
            onChange={(e) => {
              setFilters({ ...filters, floorId: e.target.value });
              setPage(0);
            }}
            sx={{ minWidth: 150 }}
          >
            <MenuItem value="">{t('common.all')}</MenuItem>
            {floors.map((floor) => (
              <MenuItem key={floor.id} value={floor.id}>
                {floor.name}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            size="small"
            label={t('common.status')}
            value={filters.status}
            onChange={(e) => {
              setFilters({ ...filters, status: e.target.value });
              setPage(0);
            }}
            sx={{ minWidth: 170 }}
          >
            <MenuItem value="">{t('common.all')}</MenuItem>
            {statusOptions.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            size="small"
            label={t('common.search')}
            placeholder={t('apartments.searchPlaceholder')}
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
      {notice && (
        <Alert severity="success" onClose={() => setNotice('')}>
          {notice}
        </Alert>
      )}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{t('apartments.code')}</TableCell>
              <TableCell>{t('apartments.floor')}</TableCell>
              <TableCell align="right">{t('apartments.area')}</TableCell>
              <TableCell align="right">{t('apartments.bedrooms')}</TableCell>
              <TableCell>{t('common.status')}</TableCell>
              <TableCell>{t('apartments.primaryContact')}</TableCell>
              <TableCell align="right">{t('apartments.residents')}</TableCell>
              <TableCell align="right">{t('apartments.vehicles')}</TableCell>
              <TableCell align="right">{t('common.actions')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.items.map((apartment) => (
              <TableRow key={apartment.id} hover>
                <TableCell>
                  <strong>{apartment.code}</strong>
                </TableCell>
                <TableCell>{apartment.floorName}</TableCell>
                <TableCell align="right">
                  {apartment.area > 0 ? `${apartment.area} m²` : ''}
                </TableCell>
                <TableCell align="right">{apartment.bedroomCount || ''}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={t(`enums.apartmentStatus.${apartment.status}`)}
                    color={ApartmentStatusColor[apartment.status]}
                  />
                </TableCell>
                <TableCell>
                  {apartment.primaryContactName}
                  {apartment.primaryContactPhone && (
                    <Typography variant="caption" color="text.secondary" display="block">
                      {apartment.primaryContactPhone}
                    </Typography>
                  )}
                </TableCell>
                <TableCell align="right">{apartment.residentCount}</TableCell>
                <TableCell align="right">{apartment.vehicleCount}</TableCell>
                <TableCell align="right">
                  <Tooltip title={t('apartments.detail')}>
                    <IconButton size="small" onClick={() => openDetail(apartment)}>
                      <ViewListIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  {can(P.apartments.edit) && (
                    <Tooltip title={t('common.edit')}>
                      <IconButton
                        size="small"
                        onClick={() =>
                          setForm({
                            id: apartment.id,
                            floorId: apartment.floorId,
                            code: apartment.code,
                            area: apartment.area,
                            bedroomCount: apartment.bedroomCount,
                            status: apartment.status,
                          })
                        }
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {can(P.apartments.delete) && (
                    <Tooltip title={t('common.delete')}>
                      <IconButton size="small" color="error" onClick={() => remove(apartment)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {data.items.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} align="center">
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

      {/* Create / edit apartment */}
      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="xs">
        <DialogTitle>{form?.id ? t('apartments.edit') : t('apartments.add')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              select
              label={t('apartments.floor')}
              value={form?.floorId ?? ''}
              onChange={(e) => setForm({ ...form, floorId: e.target.value })}
            >
              {floors.map((floor) => (
                <MenuItem key={floor.id} value={floor.id}>
                  {floor.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label={t('apartments.code')}
              value={form?.code ?? ''}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              required
            />
            <TextField
              label={`${t('apartments.area')} (m²)`}
              type="number"
              value={form?.area ?? 0}
              onChange={(e) => setForm({ ...form, area: e.target.value })}
            />
            <TextField
              label={t('apartments.bedroomsFull')}
              type="number"
              value={form?.bedroomCount ?? 0}
              onChange={(e) => setForm({ ...form, bedroomCount: e.target.value })}
            />
            <TextField
              select
              label={t('common.status')}
              value={form?.status ?? 1}
              onChange={(e) => setForm({ ...form, status: Number(e.target.value) })}
            >
              {statusOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={save}>
            {t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Bulk generation */}
      <Dialog open={generateOpen} onClose={() => setGenerateOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>{t('apartments.generateTitle')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label={t('apartments.fromLevel')}
              type="number"
              value={generateForm.fromLevel}
              onChange={(e) => setGenerateForm({ ...generateForm, fromLevel: e.target.value })}
            />
            <TextField
              label={t('apartments.toLevel')}
              type="number"
              value={generateForm.toLevel}
              onChange={(e) => setGenerateForm({ ...generateForm, toLevel: e.target.value })}
            />
            <TextField
              label={t('apartments.perFloor')}
              type="number"
              helperText={t('apartments.perFloorHint')}
              value={generateForm.apartmentsPerFloor}
              onChange={(e) =>
                setGenerateForm({ ...generateForm, apartmentsPerFloor: e.target.value })
              }
            />
            <TextField
              label={t('apartments.codePrefix')}
              helperText={t('apartments.codePrefixHint')}
              value={generateForm.codePrefix}
              onChange={(e) => setGenerateForm({ ...generateForm, codePrefix: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setGenerateOpen(false)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={generate}>
            {t('common.create')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Apartment details */}
      <Dialog open={Boolean(detail)} onClose={() => setDetail(null)} fullWidth maxWidth="md">
        <DialogTitle>
          {t('apartments.detailTitle', { code: detail?.code, building: detail?.buildingName })}
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" sx={{ mb: 2 }}>
            {t('apartments.summary', {
              floor: detail?.floorName,
              area: detail?.area,
              bedrooms: detail?.bedroomCount,
              status: t(`enums.apartmentStatus.${detail?.status ?? 0}`),
            })}
          </Typography>

          <Typography variant="subtitle2" fontWeight={700}>
            {t('apartments.residentsCount', { count: detail?.residents?.length ?? 0 })}
          </Typography>
          <Table size="small" sx={{ mb: 2 }}>
            <TableHead>
              <TableRow>
                <TableCell>{t('residents.fullName')}</TableCell>
                <TableCell>{t('residents.type')}</TableCell>
                <TableCell>{t('residents.phone')}</TableCell>
                <TableCell>{t('apartments.appAccount')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {detail?.residents?.map((resident) => (
                <TableRow key={resident.id}>
                  <TableCell>
                    {resident.fullName}
                    {resident.isPrimaryContact && (
                      <Chip size="small" label={t('residents.primaryContact')} sx={{ ml: 1 }} />
                    )}
                  </TableCell>
                  <TableCell>{t(`enums.residentType.${resident.type}`)}</TableCell>
                  <TableCell>{resident.phone}</TableCell>
                  <TableCell>{resident.userName ?? t('common.notAvailable')}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Divider sx={{ my: 2 }} />

          <Typography variant="subtitle2" fontWeight={700}>
            {t('apartments.vehiclesCount', { count: detail?.vehicles?.length ?? 0 })}
          </Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>{t('vehicles.plateNumber')}</TableCell>
                <TableCell>{t('vehicles.type')}</TableCell>
                <TableCell>{t('apartments.owner')}</TableCell>
                <TableCell>{t('apartments.card')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {detail?.vehicles?.map((vehicle) => (
                <TableRow key={vehicle.id}>
                  <TableCell>{vehicle.plateNumber}</TableCell>
                  <TableCell>{t(`enums.vehicleType.${vehicle.type}`)}</TableCell>
                  <TableCell>{vehicle.residentName ?? t('common.notAvailable')}</TableCell>
                  <TableCell>{vehicle.cardNumber ?? t('common.notAvailable')}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {detail?.pets?.length > 0 && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" fontWeight={700}>
                {t('apartments.pets')}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1 }} flexWrap="wrap" useFlexGap>
                {detail.pets.map((pet) => (
                  <Chip key={pet.id} label={`${pet.name} (${pet.species})`} size="small" />
                ))}
              </Stack>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetail(null)}>{t('common.close')}</Button>
        </DialogActions>
      </Dialog>

      <ImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        buildingId={buildingId}
        kind="apartments"
        onDone={load}
      />
    </Stack>
  );
}
