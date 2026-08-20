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
import api, { errorMessage, paging } from '../api/client';
import { P } from '../api/permissions';
import BuildingFilter from '../components/BuildingFilter';
import ImportDialog from '../components/ImportDialog';
import { ApartmentStatus, ApartmentStatusColor, ResidentType, VehicleType, options } from '../api/enums';
import { useAuth } from '../context/AuthContext';

const emptyForm = { floorId: '', code: '', area: 0, bedroomCount: 1, status: 1 };

export default function ApartmentsPage() {
  const { can } = useAuth();

  const [buildingId, setBuildingId] = useState(null);
  const [floors, setFloors] = useState([]);
  const [filters, setFilters] = useState({ floorId: '', status: '' });
  // keyword = đang gõ, search = đã bấm Enter. Tách ra để không gọi API mỗi ký tự.
  const [keyword, setKeyword] = useState('');
  const [search, setSearch] = useState('');
  const [data, setData] = useState({ items: [], totalCount: 0 });
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [error, setError] = useState('');

  const [form, setForm] = useState(null); // { id?, ...emptyForm }
  const [detail, setDetail] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [generateForm, setGenerateForm] = useState({
    fromLevel: 1,
    toLevel: 10,
    apartmentsPerFloor: 4,
    codePrefix: 'A',
  });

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
      const payload = { ...form, area: Number(form.area) || 0, bedroomCount: Number(form.bedroomCount) || 0 };
      if (form.id) await api.put(`/api/app/apartment/${form.id}`, payload);
      else await api.post('/api/app/apartment', payload);
      setForm(null);
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function remove(apartment) {
    if (!window.confirm(`Xóa căn hộ ${apartment.code}?`)) return;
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
      alert(`Đã tạo ${result.createdCount} bản ghi, bỏ qua ${result.skippedCount} bản ghi đã tồn tại.`);
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Stack spacing={2}>
      <Stack direction="row" alignItems="center" spacing={2} flexWrap="wrap" useFlexGap>
        <Typography variant="h5" fontWeight={700} sx={{ flexGrow: 1 }}>
          Căn hộ
        </Typography>

        {can(P.apartments.create) && (
          <>
            <Button startIcon={<UploadFileIcon />} onClick={() => setImportOpen(true)}>
              Nhập Excel
            </Button>
            <Button onClick={() => setGenerateOpen(true)}>Sinh tầng/căn hàng loạt</Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setForm({ ...emptyForm, floorId: floors[0]?.id ?? '' })}
              disabled={floors.length === 0}
            >
              Thêm căn hộ
            </Button>
          </>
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
            label="Tầng"
            value={filters.floorId}
            onChange={(e) => { setFilters({ ...filters, floorId: e.target.value }); setPage(0); }}
            sx={{ minWidth: 150 }}
          >
            <MenuItem value="">Tất cả</MenuItem>
            {floors.map((f) => (
              <MenuItem key={f.id} value={f.id}>
                {f.name}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            size="small"
            label="Trạng thái"
            value={filters.status}
            onChange={(e) => { setFilters({ ...filters, status: e.target.value }); setPage(0); }}
            sx={{ minWidth: 150 }}
          >
            <MenuItem value="">Tất cả</MenuItem>
            {options(ApartmentStatus).map((o) => (
              <MenuItem key={o.value} value={o.value}>
                {o.label}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            size="small"
            label="Tìm kiếm"
            placeholder="Mã căn, tên hoặc SĐT cư dân (Enter để tìm)"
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
              <TableCell>Mã căn</TableCell>
              <TableCell>Tầng</TableCell>
              <TableCell align="right">Diện tích</TableCell>
              <TableCell align="right">PN</TableCell>
              <TableCell>Trạng thái</TableCell>
              <TableCell>Liên hệ chính</TableCell>
              <TableCell align="right">Nhân khẩu</TableCell>
              <TableCell align="right">Xe</TableCell>
              <TableCell align="right">Thao tác</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.items.map((a) => (
              <TableRow key={a.id} hover>
                <TableCell>
                  <strong>{a.code}</strong>
                </TableCell>
                <TableCell>{a.floorName}</TableCell>
                <TableCell align="right">{a.area > 0 ? `${a.area} m²` : ''}</TableCell>
                <TableCell align="right">{a.bedroomCount || ''}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={ApartmentStatus[a.status]}
                    color={ApartmentStatusColor[a.status]}
                  />
                </TableCell>
                <TableCell>
                  {a.primaryContactName}
                  {a.primaryContactPhone && (
                    <Typography variant="caption" color="text.secondary" display="block">
                      {a.primaryContactPhone}
                    </Typography>
                  )}
                </TableCell>
                <TableCell align="right">{a.residentCount}</TableCell>
                <TableCell align="right">{a.vehicleCount}</TableCell>
                <TableCell align="right">
                  <Tooltip title="Chi tiết">
                    <IconButton size="small" onClick={() => openDetail(a)}>
                      <ViewListIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  {can(P.apartments.edit) && (
                    <Tooltip title="Sửa">
                      <IconButton
                        size="small"
                        onClick={() =>
                          setForm({
                            id: a.id,
                            floorId: a.floorId,
                            code: a.code,
                            area: a.area,
                            bedroomCount: a.bedroomCount,
                            status: a.status,
                          })
                        }
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {can(P.apartments.delete) && (
                    <Tooltip title="Xóa">
                      <IconButton size="small" color="error" onClick={() => remove(a)}>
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

      {/* Dialog thêm/sửa căn hộ */}
      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="xs">
        <DialogTitle>{form?.id ? 'Sửa căn hộ' : 'Thêm căn hộ'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              select
              label="Tầng"
              value={form?.floorId ?? ''}
              onChange={(e) => setForm({ ...form, floorId: e.target.value })}
            >
              {floors.map((f) => (
                <MenuItem key={f.id} value={f.id}>
                  {f.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Mã căn hộ"
              value={form?.code ?? ''}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              required
            />
            <TextField
              label="Diện tích (m²)"
              type="number"
              value={form?.area ?? 0}
              onChange={(e) => setForm({ ...form, area: e.target.value })}
            />
            <TextField
              label="Số phòng ngủ"
              type="number"
              value={form?.bedroomCount ?? 0}
              onChange={(e) => setForm({ ...form, bedroomCount: e.target.value })}
            />
            <TextField
              select
              label="Trạng thái"
              value={form?.status ?? 1}
              onChange={(e) => setForm({ ...form, status: Number(e.target.value) })}
            >
              {options(ApartmentStatus).map((o) => (
                <MenuItem key={o.value} value={o.value}>
                  {o.label}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)}>Hủy</Button>
          <Button variant="contained" onClick={save}>
            Lưu
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog sinh tầng/căn hàng loạt */}
      <Dialog open={generateOpen} onClose={() => setGenerateOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Sinh tầng và căn hộ hàng loạt</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Từ tầng"
              type="number"
              value={generateForm.fromLevel}
              onChange={(e) => setGenerateForm({ ...generateForm, fromLevel: e.target.value })}
            />
            <TextField
              label="Đến tầng"
              type="number"
              value={generateForm.toLevel}
              onChange={(e) => setGenerateForm({ ...generateForm, toLevel: e.target.value })}
            />
            <TextField
              label="Số căn mỗi tầng"
              type="number"
              helperText="0 = chỉ tạo tầng"
              value={generateForm.apartmentsPerFloor}
              onChange={(e) => setGenerateForm({ ...generateForm, apartmentsPerFloor: e.target.value })}
            />
            <TextField
              label="Tiền tố mã căn"
              helperText="Ví dụ A sẽ sinh A01.01, A01.02..."
              value={generateForm.codePrefix}
              onChange={(e) => setGenerateForm({ ...generateForm, codePrefix: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setGenerateOpen(false)}>Hủy</Button>
          <Button variant="contained" onClick={generate}>
            Tạo
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog chi tiết căn hộ */}
      <Dialog open={Boolean(detail)} onClose={() => setDetail(null)} fullWidth maxWidth="md">
        <DialogTitle>
          Căn hộ {detail?.code} — {detail?.buildingName}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={1} sx={{ mb: 2 }}>
            <Typography variant="body2">
              {detail?.floorName} · {detail?.area} m² · {detail?.bedroomCount} phòng ngủ ·{' '}
              {ApartmentStatus[detail?.status]}
            </Typography>
          </Stack>

          <Typography variant="subtitle2" fontWeight={700}>
            Nhân khẩu ({detail?.residents?.length ?? 0})
          </Typography>
          <Table size="small" sx={{ mb: 2 }}>
            <TableHead>
              <TableRow>
                <TableCell>Họ tên</TableCell>
                <TableCell>Loại</TableCell>
                <TableCell>Điện thoại</TableCell>
                <TableCell>Tài khoản app</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {detail?.residents?.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    {r.fullName}
                    {r.isPrimaryContact && <Chip size="small" label="Liên hệ chính" sx={{ ml: 1 }} />}
                  </TableCell>
                  <TableCell>{ResidentType[r.type]}</TableCell>
                  <TableCell>{r.phone}</TableCell>
                  <TableCell>{r.userName ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Divider sx={{ my: 2 }} />

          <Typography variant="subtitle2" fontWeight={700}>
            Xe ({detail?.vehicles?.length ?? 0})
          </Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Biển số</TableCell>
                <TableCell>Loại</TableCell>
                <TableCell>Chủ xe</TableCell>
                <TableCell>Thẻ</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {detail?.vehicles?.map((v) => (
                <TableRow key={v.id}>
                  <TableCell>{v.plateNumber}</TableCell>
                  <TableCell>{VehicleType[v.type]}</TableCell>
                  <TableCell>{v.residentName ?? '—'}</TableCell>
                  <TableCell>{v.cardNumber ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {detail?.pets?.length > 0 && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" fontWeight={700}>
                Thú cưng
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1 }} flexWrap="wrap" useFlexGap>
                {detail.pets.map((p) => (
                  <Chip key={p.id} label={`${p.name} (${p.species})`} size="small" />
                ))}
              </Stack>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetail(null)}>Đóng</Button>
        </DialogActions>
      </Dialog>

      <ImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        buildingId={buildingId}
        kind="apartments"
        title="Nhập căn hộ từ Excel"
        onDone={load}
      />
    </Stack>
  );
}
