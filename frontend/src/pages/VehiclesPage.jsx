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
import api, { errorMessage, paging } from '../api/client';
import { P } from '../api/permissions';
import BuildingFilter from '../components/BuildingFilter';
import { VehicleType, formatDate, options } from '../api/enums';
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
  const { can } = useAuth();

  const [buildingId, setBuildingId] = useState(null);
  const [apartments, setApartments] = useState([]);
  const [residents, setResidents] = useState([]);
  const [filters, setFilters] = useState({ type: '' });
  // keyword = đang gõ, search = đã bấm Enter. Tách ra để không gọi API mỗi ký tự.
  const [keyword, setKeyword] = useState('');
  const [search, setSearch] = useState('');
  const [data, setData] = useState({ items: [], totalCount: 0 });
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);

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

  // Danh sách chủ xe chỉ lấy trong đúng căn hộ đang chọn.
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
    if (!window.confirm(`Xóa xe ${vehicle.plateNumber}?`)) return;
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
          Xe đăng ký
        </Typography>
        {can(P.vehicles.create) && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setForm({ ...emptyForm, apartmentId: apartments[0]?.id ?? '' })}
            disabled={apartments.length === 0}
          >
            Đăng ký xe
          </Button>
        )}
      </Stack>

      <Paper sx={{ p: 2 }}>
        <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
          <BuildingFilter
            value={buildingId}
            onChange={(id) => { setBuildingId(id); setPage(0); setKeyword(''); setSearch(''); }}
          />

          <TextField
            select
            size="small"
            label="Loại xe"
            value={filters.type}
            onChange={(e) => { setFilters({ ...filters, type: e.target.value }); setPage(0); }}
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="">Tất cả</MenuItem>
            {options(VehicleType).map((o) => (
              <MenuItem key={o.value} value={o.value}>
                {o.label}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            size="small"
            label="Tìm kiếm"
            placeholder="Biển số, mã thẻ hoặc mã căn (Enter để tìm)"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              setPage(0);
              setSearch(keyword);
            }}
            sx={{ minWidth: 260 }}
          />
        </Stack>
      </Paper>

      {error && <Alert severity="error">{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Biển số</TableCell>
              <TableCell>Loại</TableCell>
              <TableCell>Căn hộ</TableCell>
              <TableCell>Chủ xe</TableCell>
              <TableCell>Thẻ</TableCell>
              <TableCell>Hết hạn</TableCell>
              <TableCell>Trạng thái</TableCell>
              <TableCell align="right">Thao tác</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.items.map((v) => (
              <TableRow key={v.id} hover>
                <TableCell>
                  <strong>{v.plateNumber}</strong>
                </TableCell>
                <TableCell>{VehicleType[v.type]}</TableCell>
                <TableCell>{v.apartmentCode}</TableCell>
                <TableCell>{v.residentName ?? '—'}</TableCell>
                <TableCell>{v.cardNumber ?? '—'}</TableCell>
                <TableCell>{formatDate(v.expiredAt)}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={v.isActive ? 'Đang dùng' : 'Ngừng'}
                    color={v.isActive ? 'success' : 'default'}
                  />
                </TableCell>
                <TableCell align="right">
                  {can(P.vehicles.edit) && (
                    <Tooltip title="Sửa">
                      <IconButton
                        size="small"
                        onClick={() =>
                          setForm({
                            ...emptyForm,
                            ...v,
                            residentId: v.residentId ?? '',
                            registeredAt: v.registeredAt?.slice(0, 10) ?? '',
                            expiredAt: v.expiredAt?.slice(0, 10) ?? '',
                          })
                        }
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {can(P.vehicles.delete) && (
                    <Tooltip title="Xóa">
                      <IconButton size="small" color="error" onClick={() => remove(v)}>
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
                  Không có dữ liệu
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        <TablePagination
          component="div"
          count={data.totalCount}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          rowsPerPage={pageSize}
          onRowsPerPageChange={(e) => { setPageSize(Number(e.target.value)); setPage(0); }}
          rowsPerPageOptions={[25, 50, 100]}
          labelRowsPerPage="Số dòng"
        />
      </TableContainer>

      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="sm">
        <DialogTitle>{form?.id ? 'Sửa thông tin xe' : 'Đăng ký xe'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              select
              label="Căn hộ"
              value={form?.apartmentId ?? ''}
              onChange={(e) => setForm({ ...form, apartmentId: e.target.value, residentId: '' })}
              required
            >
              {apartments.map((a) => (
                <MenuItem key={a.id} value={a.id}>
                  {a.code} — {a.floorName}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Chủ xe"
              helperText="Có thể bỏ trống nếu quản lý theo căn hộ"
              value={residents.some((r) => r.id === form?.residentId) ? form.residentId : ''}
              onChange={(e) => setForm({ ...form, residentId: e.target.value })}
            >
              <MenuItem value="">Không chỉ định</MenuItem>
              {residents.map((r) => (
                <MenuItem key={r.id} value={r.id}>
                  {r.fullName}
                </MenuItem>
              ))}
            </TextField>

            <Stack direction="row" spacing={2}>
              <TextField
                label="Biển số"
                value={form?.plateNumber ?? ''}
                onChange={(e) => setForm({ ...form, plateNumber: e.target.value })}
                required
                fullWidth
              />
              <TextField
                select
                label="Loại xe"
                value={form?.type ?? 0}
                onChange={(e) => setForm({ ...form, type: Number(e.target.value) })}
                fullWidth
              >
                {options(VehicleType).map((o) => (
                  <MenuItem key={o.value} value={o.value}>
                    {o.label}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>

            <Stack direction="row" spacing={2}>
              <TextField
                label="Hãng xe"
                value={form?.brand ?? ''}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                fullWidth
              />
              <TextField
                label="Màu"
                value={form?.color ?? ''}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
                fullWidth
              />
            </Stack>

            <Stack direction="row" spacing={2}>
              <TextField
                label="Mã thẻ/RFID"
                value={form?.cardNumber ?? ''}
                onChange={(e) => setForm({ ...form, cardNumber: e.target.value })}
                fullWidth
              />
              <TextField
                label="Ngày hết hạn"
                type="date"
                InputLabelProps={{ shrink: true }}
                value={form?.expiredAt ?? ''}
                onChange={(e) => setForm({ ...form, expiredAt: e.target.value })}
                fullWidth
              />
            </Stack>

            <TextField
              label="Ghi chú"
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
              label="Đang sử dụng"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)}>Hủy</Button>
          <Button variant="contained" onClick={save}>
            Lưu
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
