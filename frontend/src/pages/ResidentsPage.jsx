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
import BadgeIcon from '@mui/icons-material/Badge';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api, { errorMessage, paging } from '../api/client';
import BuildingFilter from '../components/BuildingFilter';
import ImportDialog from '../components/ImportDialog';
import { GenderValues, ResidentTypeValues, enumOptions, formatDate } from '../api/enums';
import { P } from '../api/permissions';
import { useAuth } from '../context/AuthContext';

const emptyForm = {
  apartmentId: '',
  fullName: '',
  phone: '',
  email: '',
  identityNumber: '',
  dateOfBirth: '',
  gender: 0,
  type: 0,
  relationshipToOwner: '',
  isPrimaryContact: false,
  movedInAt: '',
  movedOutAt: '',
  note: '',
  isActive: true,
};

// The API expects DateTime?, so empty strings must be sent as null.
const toDate = (value) => value || null;

export default function ResidentsPage() {
  const { t } = useTranslation();
  const { can } = useAuth();

  const [buildingId, setBuildingId] = useState(null);
  const [apartments, setApartments] = useState([]);
  const [filters, setFilters] = useState({ type: '' });
  const [keyword, setKeyword] = useState('');
  const [search, setSearch] = useState('');
  const [data, setData] = useState({ items: [], totalCount: 0 });
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [error, setError] = useState('');

  const [form, setForm] = useState(null);
  const [accountDialog, setAccountDialog] = useState(null);
  const [importOpen, setImportOpen] = useState(false);

  const typeOptions = enumOptions(t, 'residentType', ResidentTypeValues);
  const genderOptions = enumOptions(t, 'gender', GenderValues);

  const load = useCallback(async () => {
    if (!buildingId) return;
    setError('');
    try {
      const { data: result } = await api.get('/api/app/resident', {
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

  async function save() {
    try {
      const payload = {
        ...form,
        email: form.email || null,
        dateOfBirth: toDate(form.dateOfBirth),
        movedInAt: toDate(form.movedInAt),
        movedOutAt: toDate(form.movedOutAt),
      };
      if (form.id) await api.put(`/api/app/resident/${form.id}`, payload);
      else await api.post('/api/app/resident', payload);
      setForm(null);
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function remove(resident) {
    if (!window.confirm(t('residents.confirmDelete', { name: resident.fullName }))) return;
    try {
      await api.delete(`/api/app/resident/${resident.id}`);
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function createAccount() {
    try {
      await api.post(`/api/app/resident/${accountDialog.resident.id}/account`, {
        userName: accountDialog.userName,
        password: accountDialog.password,
      });
      setAccountDialog(null);
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Stack spacing={2}>
      <Stack direction="row" alignItems="center" spacing={2} flexWrap="wrap" useFlexGap>
        <Typography variant="h5" fontWeight={700} sx={{ flexGrow: 1 }}>
          {t('residents.title')}
        </Typography>

        {can(P.residents.create) && (
          <>
            <Button startIcon={<UploadFileIcon />} onClick={() => setImportOpen(true)}>
              {t('residents.importExcel')}
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setForm({ ...emptyForm, apartmentId: apartments[0]?.id ?? '' })}
              disabled={apartments.length === 0}
            >
              {t('residents.add')}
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
            label={t('residents.type')}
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
            placeholder={t('residents.searchPlaceholder')}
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
              <TableCell>{t('residents.fullName')}</TableCell>
              <TableCell>{t('residents.apartment')}</TableCell>
              <TableCell>{t('residents.type')}</TableCell>
              <TableCell>{t('residents.phone')}</TableCell>
              <TableCell>{t('residents.dateOfBirth')}</TableCell>
              <TableCell>{t('residents.appAccount')}</TableCell>
              <TableCell align="right">{t('common.actions')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.items.map((resident) => (
              <TableRow key={resident.id} hover>
                <TableCell>
                  {resident.fullName}
                  {resident.isPrimaryContact && (
                    <Chip
                      size="small"
                      label={t('residents.primaryContact')}
                      color="primary"
                      sx={{ ml: 1 }}
                    />
                  )}
                  {!resident.isActive && (
                    <Chip size="small" label={t('residents.movedOut')} sx={{ ml: 1 }} />
                  )}
                </TableCell>
                <TableCell>{resident.apartmentCode}</TableCell>
                <TableCell>{t(`enums.residentType.${resident.type}`)}</TableCell>
                <TableCell>{resident.phone}</TableCell>
                <TableCell>{formatDate(resident.dateOfBirth)}</TableCell>
                <TableCell>{resident.userName ?? t('common.notAvailable')}</TableCell>
                <TableCell align="right">
                  {can(P.residents.manageAccount) && !resident.userId && (
                    <Tooltip title={t('residents.createAccount')}>
                      <IconButton
                        size="small"
                        onClick={() =>
                          setAccountDialog({
                            resident,
                            userName: (resident.phone || '').trim(),
                            password: '',
                          })
                        }
                      >
                        <BadgeIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {can(P.residents.edit) && (
                    <Tooltip title={t('common.edit')}>
                      <IconButton
                        size="small"
                        onClick={() =>
                          setForm({
                            ...emptyForm,
                            ...resident,
                            dateOfBirth: resident.dateOfBirth?.slice(0, 10) ?? '',
                            movedInAt: resident.movedInAt?.slice(0, 10) ?? '',
                            movedOutAt: resident.movedOutAt?.slice(0, 10) ?? '',
                          })
                        }
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {can(P.residents.delete) && (
                    <Tooltip title={t('common.delete')}>
                      <IconButton size="small" color="error" onClick={() => remove(resident)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {data.items.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} align="center">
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

      {/* Create / edit resident */}
      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="sm">
        <DialogTitle>{form?.id ? t('residents.edit') : t('residents.add')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              select
              label={t('residents.apartment')}
              value={form?.apartmentId ?? ''}
              onChange={(e) => setForm({ ...form, apartmentId: e.target.value })}
              required
            >
              {apartments.map((apartment) => (
                <MenuItem key={apartment.id} value={apartment.id}>
                  {apartment.code} — {apartment.floorName}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label={t('residents.fullName')}
              value={form?.fullName ?? ''}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              required
            />

            <Stack direction="row" spacing={2}>
              <TextField
                label={t('residents.phone')}
                value={form?.phone ?? ''}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                fullWidth
              />
              <TextField
                label={t('residents.email')}
                value={form?.email ?? ''}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                fullWidth
              />
            </Stack>

            <Stack direction="row" spacing={2}>
              <TextField
                label={t('residents.identityNumber')}
                value={form?.identityNumber ?? ''}
                onChange={(e) => setForm({ ...form, identityNumber: e.target.value })}
                fullWidth
              />
              <TextField
                label={t('residents.dateOfBirth')}
                type="date"
                InputLabelProps={{ shrink: true }}
                value={form?.dateOfBirth ?? ''}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                fullWidth
              />
            </Stack>

            <Stack direction="row" spacing={2}>
              <TextField
                select
                label={t('residents.gender')}
                value={form?.gender ?? 0}
                onChange={(e) => setForm({ ...form, gender: Number(e.target.value) })}
                fullWidth
              >
                {genderOptions.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label={t('residents.type')}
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
                label={t('residents.relationship')}
                value={form?.relationshipToOwner ?? ''}
                onChange={(e) => setForm({ ...form, relationshipToOwner: e.target.value })}
                fullWidth
              />
              <TextField
                label={t('residents.movedIn')}
                type="date"
                InputLabelProps={{ shrink: true }}
                value={form?.movedInAt ?? ''}
                onChange={(e) => setForm({ ...form, movedInAt: e.target.value })}
                fullWidth
              />
            </Stack>

            <TextField
              label={t('residents.note')}
              multiline
              rows={2}
              value={form?.note ?? ''}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
            />

            <Stack direction="row" spacing={2}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={form?.isPrimaryContact ?? false}
                    onChange={(e) => setForm({ ...form, isPrimaryContact: e.target.checked })}
                  />
                }
                label={t('residents.primaryContact')}
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={form?.isActive ?? true}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                }
                label={t('residents.living')}
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={save}>
            {t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Create resident app account */}
      <Dialog
        open={Boolean(accountDialog)}
        onClose={() => setAccountDialog(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>
          {t('residents.createAccountFor', { name: accountDialog?.resident.fullName })}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label={t('users.userName')}
              helperText={t('residents.userNameHint')}
              value={accountDialog?.userName ?? ''}
              onChange={(e) => setAccountDialog({ ...accountDialog, userName: e.target.value })}
            />
            <TextField
              label={t('residents.tempPassword')}
              type="password"
              helperText={t('residents.tempPasswordHint')}
              value={accountDialog?.password ?? ''}
              onChange={(e) => setAccountDialog({ ...accountDialog, password: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAccountDialog(null)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={createAccount}>
            {t('residents.createAccountAction')}
          </Button>
        </DialogActions>
      </Dialog>

      <ImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        buildingId={buildingId}
        kind="residents"
        onDone={load}
      />
    </Stack>
  );
}
