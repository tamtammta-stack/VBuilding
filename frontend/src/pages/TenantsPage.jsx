import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import api, { errorMessage } from '../api/client';
import { P } from '../api/permissions';
import { useAuth } from '../context/AuthContext';

const emptyForm = { name: '', adminEmailAddress: '', adminPassword: '' };

/** Dùng module TenantManagement của ABP: /api/multi-tenancy/tenants */
export default function TenantsPage() {
  const { can } = useAuth();

  const [tenants, setTenants] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);

  function load() {
    api
      .get('/api/multi-tenancy/tenants', { params: { MaxResultCount: 100 } })
      .then(({ data }) => setTenants(data.items ?? []))
      .catch((e) => setError(errorMessage(e)));
  }

  useEffect(load, []);

  async function create() {
    try {
      await api.post('/api/multi-tenancy/tenants', form);
      setForm(null);
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Stack spacing={2}>
      <Stack direction="row" alignItems="center" spacing={2}>
        <Typography variant="h5" fontWeight={700} sx={{ flexGrow: 1 }}>
          Tenant (khách hàng SaaS)
        </Typography>
        {can(P.tenants.create) && (
          <Button variant="contained" onClick={() => setForm({ ...emptyForm })}>
            Thêm tenant
          </Button>
        )}
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Tên tenant</TableCell>
              <TableCell>Id</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {tenants.map((t) => (
              <TableRow key={t.id} hover>
                <TableCell>{t.name}</TableCell>
                <TableCell>
                  <Typography variant="caption" color="text.secondary">
                    {t.id}
                  </Typography>
                </TableCell>
              </TableRow>
            ))}
            {tenants.length === 0 && (
              <TableRow>
                <TableCell colSpan={2} align="center">
                  Không có dữ liệu
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="xs">
        <DialogTitle>Thêm tenant</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Tên tenant"
              helperText="Dùng để đăng nhập, vd: demo"
              value={form?.name ?? ''}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <TextField
              label="Email quản trị viên"
              value={form?.adminEmailAddress ?? ''}
              onChange={(e) => setForm({ ...form, adminEmailAddress: e.target.value })}
              required
            />
            <TextField
              label="Mật khẩu quản trị viên"
              type="password"
              value={form?.adminPassword ?? ''}
              onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
              required
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)}>Hủy</Button>
          <Button variant="contained" onClick={create}>
            Tạo
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
