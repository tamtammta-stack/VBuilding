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
import { useTranslation } from 'react-i18next';
import api, { errorMessage, paging } from '../api/client';
import { P } from '../api/permissions';
import { useAuth } from '../context/AuthContext';

const emptyForm = { userName: '', name: '', email: '', password: '', roleNames: [] };

/** This screen talks directly to ABP's Identity module: /api/identity/users. */
export default function UsersPage() {
  const { t } = useTranslation();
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

  // ABP changes a password through the user update endpoint, so the current values must be resent.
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
    if (!window.confirm(t('users.confirmDelete', { name: user.userName }))) return;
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
          {t('users.title')}
        </Typography>
        <TextField
          size="small"
          placeholder={t('common.searchHint')}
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
            {t('users.add')}
          </Button>
        )}
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{t('users.userName')}</TableCell>
              <TableCell>{t('users.fullName')}</TableCell>
              <TableCell>{t('users.email')}</TableCell>
              <TableCell>{t('users.phone')}</TableCell>
              <TableCell>{t('common.status')}</TableCell>
              <TableCell align="right">{t('common.actions')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.items.map((user) => (
              <TableRow key={user.id} hover>
                <TableCell>{user.userName}</TableCell>
                <TableCell>{user.name}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>{user.phoneNumber}</TableCell>
                <TableCell>
                  <Chip
                    label={user.isActive ? t('common.active') : t('common.locked')}
                    color={user.isActive ? 'success' : 'default'}
                    size="small"
                  />
                </TableCell>
                <TableCell align="right">
                  {can(P.users.edit) && (
                    <Tooltip title={t('users.assignRoles')}>
                      <IconButton size="small" onClick={() => openRoleDialog(user)}>
                        <SecurityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {can(P.users.edit) && (
                    <Tooltip title={t('users.resetPassword')}>
                      <IconButton
                        size="small"
                        onClick={() => setPasswordDialog({ user, newPassword: '' })}
                      >
                        <KeyIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {can(P.users.delete) && (
                    <Tooltip title={t('common.delete')}>
                      <IconButton size="small" color="error" onClick={() => remove(user)}>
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

      {/* Create user */}
      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="sm">
        <DialogTitle>{t('users.add')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label={t('users.userName')}
              value={form?.userName ?? ''}
              onChange={(e) => setForm({ ...form, userName: e.target.value })}
              required
            />
            <TextField
              label={t('users.fullName')}
              value={form?.name ?? ''}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <TextField
              label={t('users.email')}
              type="email"
              helperText={t('users.emailHint')}
              value={form?.email ?? ''}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <TextField
              label={t('auth.password')}
              type="password"
              value={form?.password ?? ''}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
            <Typography variant="subtitle2">{t('users.roles')}</Typography>
            {roles.map((role) => (
              <FormControlLabel
                key={role.id}
                control={
                  <Checkbox
                    checked={form?.roleNames.includes(role.name) ?? false}
                    onChange={() => setForm({ ...form, roleNames: toggle(form.roleNames, role.name) })}
                  />
                }
                label={role.name}
              />
            ))}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={create}>
            {t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Assign roles */}
      <Dialog open={Boolean(roleDialog)} onClose={() => setRoleDialog(null)} fullWidth maxWidth="xs">
        <DialogTitle>{t('users.rolesOf', { name: roleDialog?.user.userName })}</DialogTitle>
        <DialogContent>
          {roles.map((role) => (
            <FormControlLabel
              key={role.id}
              control={
                <Checkbox
                  checked={roleDialog?.roleNames.includes(role.name) ?? false}
                  onChange={() =>
                    setRoleDialog({ ...roleDialog, roleNames: toggle(roleDialog.roleNames, role.name) })
                  }
                />
              }
              label={role.name}
            />
          ))}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRoleDialog(null)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={saveRoles}>
            {t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reset password */}
      <Dialog
        open={Boolean(passwordDialog)}
        onClose={() => setPasswordDialog(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>{t('users.resetPassword')}</DialogTitle>
        <DialogContent>
          <TextField
            sx={{ mt: 1 }}
            fullWidth
            label={t('users.newPassword')}
            type="password"
            value={passwordDialog?.newPassword ?? ''}
            onChange={(e) => setPasswordDialog({ ...passwordDialog, newPassword: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPasswordDialog(null)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={resetPassword}>
            {t('common.confirm')}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
