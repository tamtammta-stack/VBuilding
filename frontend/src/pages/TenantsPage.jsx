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
import { useTranslation } from 'react-i18next';
import api, { errorMessage } from '../api/client';
import { P } from '../api/permissions';
import { useAuth } from '../context/AuthContext';

const emptyForm = { name: '', adminEmailAddress: '', adminPassword: '' };

/** Backed by ABP's TenantManagement module: /api/multi-tenancy/tenants */
export default function TenantsPage() {
  const { t } = useTranslation();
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
          {t('tenants.title')}
        </Typography>
        {can(P.tenants.create) && (
          <Button variant="contained" onClick={() => setForm({ ...emptyForm })}>
            {t('tenants.add')}
          </Button>
        )}
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{t('tenants.name')}</TableCell>
              <TableCell>Id</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {tenants.map((tenant) => (
              <TableRow key={tenant.id} hover>
                <TableCell>{tenant.name}</TableCell>
                <TableCell>
                  <Typography variant="caption" color="text.secondary">
                    {tenant.id}
                  </Typography>
                </TableCell>
              </TableRow>
            ))}
            {tenants.length === 0 && (
              <TableRow>
                <TableCell colSpan={2} align="center">
                  {t('common.noData')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="xs">
        <DialogTitle>{t('tenants.add')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label={t('tenants.name')}
              helperText={t('tenants.nameHint')}
              value={form?.name ?? ''}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <TextField
              label={t('tenants.adminEmail')}
              value={form?.adminEmailAddress ?? ''}
              onChange={(e) => setForm({ ...form, adminEmailAddress: e.target.value })}
              required
            />
            <TextField
              label={t('tenants.adminPassword')}
              type="password"
              value={form?.adminPassword ?? ''}
              onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
              required
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={create}>
            {t('common.create')}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
