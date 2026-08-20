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
import DeleteIcon from '@mui/icons-material/Delete';
import KeyIcon from '@mui/icons-material/Key';
import SecurityIcon from '@mui/icons-material/Security';
import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage, paging } from '../api/client';
import { P } from '../api/permissions';
import { useAuth } from '../context/AuthContext';

const emptyForm = { userName: '', name: '', email: '', password: '', roleNames: [] };

/** Màn hình này gọi thẳng module Identity của ABP: /api/identity/users. */
export default function UsersPage() {
  const { can } = useAuth();

  const [data, setData] = useState({ items: [], totalCount: 0 });
  const [roles, setRoles] = useState([]);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [keyword, setKeyword] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState(null);
  const [roleDialog, setRoleDialog] = useState(null);
  const [passwordDialog, setPasswordDialog] = useState(null);

  const load = useCallback(async () => {
    setError('');
    try {
      const { data: result } = await api.get('/api/identity/users', {
        params: { Filter: search || undefined, ...paging(page, pageSize) },
      });
      setData(result);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [search, page, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!can(P.roles.view)) return;
    api
      .get('/api/identity/roles/all')
      .then(({ data: result }) => setRoles(result.items ?? []))
      .catch(() => setRoles([]));
  }, [can]);

  async function create() {
    try {
      await api.post('/api/identity/users', {
        userName: form.userName,
        name: form.name,
        email: form.email,
        password: form.password,
        roleNames: form.roleNames,
        isActive: true,
        lockoutEnabled: true,
      });
      setForm(null);
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function openRoleDialog(user) {
    try {
      const { data: result } = await api.get(`/api/identity/users/${user.id}/roles`);
      setRoleDialog({ user, roleNames: (result.items ?? []).map((r) => r.name) });
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function saveRoles() {
    try {
      await api.put(`/api/identity/users/${roleDialog.user.id}/roles`, {
        roleNames: roleDialog.roleNames,
      });
      setRoleDialog(null);
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  // ABP đổi mật khẩu qua chính endpoint cập nhật user, nên phải gửi kèm dữ liệu hiện tại.
  async function resetPassword() {
    try {
      const { user, newPassword } = passwordDialog;
      await api.put(`/api/identity/users/${user.id}`, {
        userName: user.userName,
        name: user.name,
        surname: user.surname,
        email: user.email,
        phoneNumber: user.phoneNumber,
        isActive: user.isActive,
        lockoutEnabled: user.lockoutEnabled,
        password: newPassword,
        concurrencyStamp: user.concurrencyStamp,
      });
      setPasswordDialog(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function remove(user) {
    if (!window.confirm(`Xóa người dùng ${user.userName}?`)) return;
    try {
      await api.delete(`/api/identity/users/${user.id}`);
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  const toggle = (list, value) =>
    list.includes(value) ? list.filter((x) => x !== value) : [...list, value];

  return (
    <Stack spacing={2}>
      <Stack direction="row" alignItems="center" spacing={2}>
        <Typography variant="h5" fontWeight={700} sx={{ flexGrow: 1 }}>
          Người dùng
        </Typography>
        <TextField
          size="small"
          placeholder="Tìm kiếm (Enter)"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            setPage(0);
            setSearch(keyword);
          }}
        />
        {can(P.users.create) && (
          <Button variant="contained" onClick={() => setForm({ ...emptyForm })}>
            Thêm người dùng
          </Button>
        )}
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Tên đăng nhập</TableCell>
              <TableCell>Họ tên</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Điện thoại</TableCell>
              <TableCell>Trạng thái</TableCell>
              <TableCell align="right">Thao tác</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.items.map((u) => (
              <TableRow key={u.id} hover>
                <TableCell>{u.userName}</TableCell>
                <TableCell>{u.name}</TableCell>
                <TableCell>{u.email}</TableCell>
                <TableCell>{u.phoneNumber}</TableCell>
                <TableCell>
                  <Chip
                    label={u.isActive ? 'Hoạt động' : 'Đã khóa'}
                    color={u.isActive ? 'success' : 'default'}
                    size="small"
                  />
                </TableCell>
                <TableCell align="right">
                  {can(P.users.edit) && (
                    <Tooltip title="Gán vai trò">
                      <IconButton size="small" onClick={() => openRoleDialog(u)}>
                        <SecurityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {can(P.users.edit) && (
                    <Tooltip title="Đặt lại mật khẩu">
                      <IconButton
                        size="small"
                        onClick={() => setPasswordDialog({ user: u, newPassword: '' })}
                      >
                        <KeyIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {can(P.users.delete) && (
                    <Tooltip title="Xóa">
                      <IconButton size="small" color="error" onClick={() => remove(u)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {data.items.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center">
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
          onRowsPerPageChange={(e) => {
            setPageSize(Number(e.target.value));
            setPage(0);
          }}
          rowsPerPageOptions={[25, 50, 100]}
          labelRowsPerPage="Số dòng"
        />
      </TableContainer>

      {/* Thêm người dùng */}
      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="sm">
        <DialogTitle>Thêm người dùng</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Tên đăng nhập"
              value={form?.userName ?? ''}
              onChange={(e) => setForm({ ...form, userName: e.target.value })}
              required
            />
            <TextField
              label="Họ tên"
              value={form?.name ?? ''}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <TextField
              label="Email"
              type="email"
              helperText="ABP yêu cầu email khi tạo tài khoản"
              value={form?.email ?? ''}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <TextField
              label="Mật khẩu"
              type="password"
              value={form?.password ?? ''}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
            <Typography variant="subtitle2">Vai trò</Typography>
            {roles.map((r) => (
              <FormControlLabel
                key={r.id}
                control={
                  <Checkbox
                    checked={form?.roleNames.includes(r.name) ?? false}
                    onChange={() => setForm({ ...form, roleNames: toggle(form.roleNames, r.name) })}
                  />
                }
                label={r.name}
              />
            ))}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)}>Hủy</Button>
          <Button variant="contained" onClick={create}>
            Lưu
          </Button>
        </DialogActions>
      </Dialog>

      {/* Gán vai trò */}
      <Dialog open={Boolean(roleDialog)} onClose={() => setRoleDialog(null)} fullWidth maxWidth="xs">
        <DialogTitle>Vai trò của {roleDialog?.user.userName}</DialogTitle>
        <DialogContent>
          {roles.map((r) => (
            <FormControlLabel
              key={r.id}
              control={
                <Checkbox
                  checked={roleDialog?.roleNames.includes(r.name) ?? false}
                  onChange={() =>
                    setRoleDialog({ ...roleDialog, roleNames: toggle(roleDialog.roleNames, r.name) })
                  }
                />
              }
              label={r.name}
            />
          ))}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRoleDialog(null)}>Hủy</Button>
          <Button variant="contained" onClick={saveRoles}>
            Lưu
          </Button>
        </DialogActions>
      </Dialog>

      {/* Đặt lại mật khẩu */}
      <Dialog
        open={Boolean(passwordDialog)}
        onClose={() => setPasswordDialog(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Đặt lại mật khẩu</DialogTitle>
        <DialogContent>
          <TextField
            sx={{ mt: 1 }}
            fullWidth
            label="Mật khẩu mới"
            type="password"
            value={passwordDialog?.newPassword ?? ''}
            onChange={(e) => setPasswordDialog({ ...passwordDialog, newPassword: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPasswordDialog(null)}>Hủy</Button>
          <Button variant="contained" onClick={resetPassword}>
            Xác nhận
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
