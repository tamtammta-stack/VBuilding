import { Button, Paper, Stack, TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { tenantsApi } from '../api';
import { P } from '../api/permissions';
import DataTable from '../components/DataTable';
import FormDialog from '../components/FormDialog';
import NoticeBar from '../components/NoticeBar';
import PageHeader from '../components/PageHeader';
import StatusChip from '../components/StatusChip';
import { useAuth } from '../context/AuthContext';
import { useLookup, useNotice } from '../hooks';
import AssignPlanDialog from './plans/AssignPlanDialog';
import { useTenantPlans } from './plans/useTenantPlans';

const EMPTY_FORM = { name: '', adminEmailAddress: '', adminPassword: '' };

/** A deployment has a handful of tenants, so the screen shows them all rather than paging. */
const LIST_PARAMS = { MaxResultCount: 100 };

/** The SaaS customers themselves, backed by ABP's TenantManagement module. */
export default function TenantsPage() {
  const { t } = useTranslation();
  const { can } = useAuth();
  const notice = useNotice();
  const { run, showError } = notice;

  // `useLookup` has no reload of its own; bumping this token is how the list is asked again
  // after a tenant has been created.
  const [reloadToken, setReloadToken] = useState(0);
  const list = useLookup(() => tenantsApi.list(LIST_PARAMS), [reloadToken]);

  const [form, setForm] = useState(null);
  const [assignTarget, setAssignTarget] = useState(null);

  const canAssignPlan = can(P.plans.assign);

  // The assign dialog's picker is the catalogue, so it needs the catalogue permission — the plain
  // Plans permission a tenant manager holds would only make the request come back 403.
  const subscriptions = useTenantPlans({ notice, enabled: can(P.plans.viewCatalogue) });

  useEffect(() => {
    if (list.error) showError(list.error);
  }, [list.error, showError]);

  const set = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  async function handleCreate() {
    if (await run(() => tenantsApi.create(form))) {
      setForm(null);
      setReloadToken((token) => token + 1);
    }
  }

  async function handleAssign(draft) {
    if (await subscriptions.assign(assignTarget.tenant.id, draft)) setAssignTarget(null);
  }

  const renderPlan = (tenant) => {
    const subscription = subscriptions.subscriptionOf(tenant.id);
    if (!subscription) return t('plans.noPlan');

    return (
      <StatusChip
        label={subscription.planName}
        color={subscription.isExpired ? 'error' : 'success'}
      />
    );
  };

  const columns = [
    { key: 'name', label: t('tenants.name') },
    { key: 'plan', label: t('plans.plan'), render: renderPlan },
    {
      // The identifier is what support asks for, and "Id" is the same word in every language.
      key: 'id',
      label: 'Id',
      render: (tenant) => (
        <Typography variant="caption" color="text.secondary">
          {tenant.id}
        </Typography>
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      align: 'right',
      render: (tenant) =>
        canAssignPlan && (
          <Button
            size="small"
            onClick={() =>
              setAssignTarget({ tenant, subscription: subscriptions.subscriptionOf(tenant.id) })
            }
          >
            {t('plans.assign')}
          </Button>
        ),
    },
  ];

  const addAction = can(P.tenants.create) && (
    <Button variant="contained" onClick={() => setForm({ ...EMPTY_FORM })}>
      {t('tenants.add')}
    </Button>
  );

  return (
    <Stack spacing={2}>
      <PageHeader title={t('tenants.title')} actions={addAction} />

      <NoticeBar notice={notice.notice} onClose={notice.clear} />

      <Paper>
        <DataTable
          columns={columns}
          rows={list.options}
          loading={list.loading || subscriptions.loading}
          size="small"
        />
      </Paper>

      <AssignPlanDialog
        open={Boolean(assignTarget)}
        target={assignTarget}
        plans={subscriptions.plans}
        onClose={() => setAssignTarget(null)}
        onSubmit={handleAssign}
      />

      <FormDialog
        open={Boolean(form)}
        title={t('tenants.add')}
        onClose={() => setForm(null)}
        onSubmit={handleCreate}
        submitLabel={t('common.create')}
        maxWidth="xs"
      >
        <TextField
          label={t('tenants.name')}
          helperText={t('tenants.nameHint')}
          value={form?.name ?? ''}
          onChange={set('name')}
          required
        />
        <TextField
          label={t('tenants.adminEmail')}
          value={form?.adminEmailAddress ?? ''}
          onChange={set('adminEmailAddress')}
          required
        />
        <TextField
          label={t('tenants.adminPassword')}
          type="password"
          value={form?.adminPassword ?? ''}
          onChange={set('adminPassword')}
          required
        />
      </FormDialog>
    </Stack>
  );
}
