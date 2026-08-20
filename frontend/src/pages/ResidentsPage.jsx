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
import api, { errorMessage, paging } from '../api/client';
import { P } from '../api/permissions';
import BuildingFilter from '../components/BuildingFilter';
import ImportDialog from '../components/ImportDialog';
import { Gender, ResidentType, formatDate, options } from '../api/enums';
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
  note: '',
  isActive: true,
};

// Backend nhận DateTime? nên chuỗi rỗng phải chuyển thành null.
const toDate = (value) => (value ? value : null);

export default function ResidentsPage() {
  const { can } = useAuth();

  const [buildingId, setBuildingId] = useState(null);
  const [apartments, setApartments] = useState([]);
  const [filters, setFilters] = useState({ type: '' });
  // keyword = đang gõ, search = đã bấm Enter. Tách ra để không gọi API mỗi ký tự.
  const [keyword, setKeyword] = useState('');
  const [search, setSearch] = useState('');
  const [data, setData] = useState({ items: [], totalCount: 0 });
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [error, setError] = useState('');

  const [form, setForm] = useState(null);
  const [accountDialog, setAccountDialog] = useState(null);
  const [importOpen, setImportOpen] = useState(false);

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
    if (!window.confirm(`Xóa cư dân ${resident.fullName}?`)) return;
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
          Cư dân
        </Typography>

        {can(P.residents.create) && (
          <>
            <Button startIcon={<UploadFileIcon />} onClick={() => setImportOpen(true)}>
              Nhập Excel
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setForm({ ...emptyForm, apartmentId: apartments[0]?.id ?? '' })}
              disabled={apartments.length === 0}
            >
              Thêm cư dân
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
            label="Loại cư dân"
            value={filters.type}
            onChange={(e) => { setFilters({ ...filters, type: e.target.value }); setPage(0); }}
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="">Tất cả</MenuItem>
            {options(ResidentType).map((o) => (
              <MenuItem key={o.value} value={o.value}>
                {o.label}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            size="small"
            label="Tìm kiếm"
            placeholder="Tên, SĐT, CCCD hoặc mã căn (Enter để tìm)"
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
              <TableCell>Họ tên</TableCell>
              <TableCell>Căn hộ</TableCell>
              <TableCell>Loại</TableCell>
              <TableCell>Điện thoại</TableCell>
              <TableCell>Ngày sinh</TableCell>
              <TableCell>Tài khoản app</TableCell>
              <TableCell align="right">Thao tác</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.items.map((r) => (
              <TableRow key={r.id} hover>
                <TableCell>
                  {r.fullName}
                  {r.isPrimaryContact && (
                    <Chip size="small" label="Liên hệ chính" color="primary" sx={{ ml: 1 }} />
                  )}
                  {!r.isActive && <Chip size="small" label="Đã chuyển đi" sx={{ ml: 1 }} />}
                </TableCell>
                <TableCell>{r.apartmentCode}</TableCell>
                <TableCell>{ResidentType[r.type]}</TableCell>
                <TableCell>{r.phone}</TableCell>
                <TableCell>{formatDate(r.dateOfBirth)}</TableCell>
                <TableCell>{r.userName ?? '—'}</TableCell>
                <TableCell align="right">
                  {can(P.residents.manageAccount) && !r.userId && (
                    <Tooltip title="Tạo tài khoản app">
                      <IconButton
                        size="small"
                        onClick={() =>
                          setAccountDialog({
                            resident: r,
                            userName: (r.phone || '').trim(),
                            password: '',
                          })
                        }
                      >
                        <BadgeIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {can(P.residents.edit) && (
                    <Tooltip title="Sửa">
                      <IconButton
                        size="small"
                        onClick={() =>
                          setForm({
                            ...emptyForm,
                            ...r,
                            dateOfBirth: r.dateOfBirth?.slice(0, 10) ?? '',
                            movedInAt: r.movedInAt?.slice(0, 10) ?? '',
                            movedOutAt: r.movedOutAt?.slice(0, 10) ?? '',
                          })
                        }
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {can(P.residents.delete) && (
                    <Tooltip title="Xóa">
                      <IconButton size="small" color="error" onClick={() => remove(r)}>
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

      {/* Dialog thêm/sửa cư dân */}
      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="sm">
        <DialogTitle>{form?.id ? 'Sửa hồ sơ cư dân' : 'Thêm cư dân'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              select
              label="Căn hộ"
              value={form?.apartmentId ?? ''}
              onChange={(e) => setForm({ ...form, apartmentId: e.target.value })}
              required
            >
              {apartments.map((a) => (
                <MenuItem key={a.id} value={a.id}>
                  {a.code} — {a.floorName}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Họ tên"
              value={form?.fullName ?? ''}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              required
            />

            <Stack direction="row" spacing={2}>
              <TextField
                label="Điện thoại"
                value={form?.phone ?? ''}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                fullWidth
              />
              <TextField
                label="Email"
                value={form?.email ?? ''}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                fullWidth
              />
            </Stack>

            <Stack direction="row" spacing={2}>
              <TextField
                label="CCCD"
                value={form?.identityNumber ?? ''}
                onChange={(e) => setForm({ ...form, identityNumber: e.target.value })}
                fullWidth
              />
              <TextField
                label="Ngày sinh"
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
                label="Giới tính"
                value={form?.gender ?? 0}
                onChange={(e) => setForm({ ...form, gender: Number(e.target.value) })}
                fullWidth
              >
                {options(Gender).map((o) => (
                  <MenuItem key={o.value} value={o.value}>
                    {o.label}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Loại cư dân"
                value={form?.type ?? 0}
                onChange={(e) => setForm({ ...form, type: Number(e.target.value) })}
                fullWidth
              >
                {options(ResidentType).map((o) => (
                  <MenuItem key={o.value} value={o.value}>
                    {o.label}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>

            <Stack direction="row" spacing={2}>
              <TextField
                label="Quan hệ với chủ hộ"
                value={form?.relationshipToOwner ?? ''}
                onChange={(e) => setForm({ ...form, relationshipToOwner: e.target.value })}
                fullWidth
              />
              <TextField
                label="Ngày chuyển đến"
                type="date"
                InputLabelProps={{ shrink: true }}
                value={form?.movedInAt ?? ''}
                onChange={(e) => setForm({ ...form, movedInAt: e.target.value })}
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

            <Stack direction="row" spacing={2}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={form?.isPrimaryContact ?? false}
                    onChange={(e) => setForm({ ...form, isPrimaryContact: e.target.checked })}
                  />
                }
                label="Là đầu mối liên hệ chính"
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={form?.isActive ?? true}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                }
                label="Đang cư trú"
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)}>Hủy</Button>
          <Button variant="contained" onClick={save}>
            Lưu
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog tạo tài khoản app */}
      <Dialog open={Boolean(accountDialog)} onClose={() => setAccountDialog(null)} fullWidth maxWidth="xs">
        <DialogTitle>Tạo tài khoản cho {accountDialog?.resident.fullName}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Tên đăng nhập"
              helperText="Thường dùng số điện thoại của cư dân"
              value={accountDialog?.userName ?? ''}
              onChange={(e) => setAccountDialog({ ...accountDialog, userName: e.target.value })}
            />
            <TextField
              label="Mật khẩu tạm"
              type="password"
              helperText="Cư dân sẽ được yêu cầu đổi ở lần đăng nhập đầu"
              value={accountDialog?.password ?? ''}
              onChange={(e) => setAccountDialog({ ...accountDialog, password: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAccountDialog(null)}>Hủy</Button>
          <Button variant="contained" onClick={createAccount}>
            Tạo tài khoản
          </Button>
        </DialogActions>
      </Dialog>

      <ImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        buildingId={buildingId}
        kind="residents"
        title="Nhập cư dân từ Excel"
        onDone={load}
      />
    </Stack>
  );
}
